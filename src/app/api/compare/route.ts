import { NextRequest, NextResponse } from 'next/server';
import { validateUrl } from '@/lib/security/url-validator';
import { checkRateLimit, acquireConcurrency, releaseConcurrency } from '@/lib/security/rate-limiter';
import { fetchPage } from '@/lib/crawler/fetcher';
import { runAnalysis } from '@/lib/analyzers';
import { calculateScores } from '@/lib/scoring/engine';
import { buildComparison } from '@/lib/scoring/comparator';
import { findOrCreateSite, createAudit, updateAuditRunning, updateAuditCompleted, updateAuditFailed, insertIssues, createComparison, updateComparisonLlmInsights } from '@/lib/db/queries';
import { getClientIp } from '@/lib/security/client-ip';
import { generateComparisonInsights } from '@/lib/llm/insights';

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);

  // Rate limiting — comparison counts as 2 requests
  const rateCheck1 = checkRateLimit(ip);
  if (!rateCheck1.allowed) {
    return NextResponse.json(
      { error: rateCheck1.error },
      { status: 429, headers: rateCheck1.retryAfterMs ? { 'Retry-After': String(Math.ceil(rateCheck1.retryAfterMs / 1000)) } : {} }
    );
  }
  const rateCheck2 = checkRateLimit(ip);
  if (!rateCheck2.allowed) {
    return NextResponse.json(
      { error: rateCheck2.error },
      { status: 429, headers: rateCheck2.retryAfterMs ? { 'Retry-After': String(Math.ceil(rateCheck2.retryAfterMs / 1000)) } : {} }
    );
  }

  // Parse body
  let url: string;
  let competitorUrl: string;
  try {
    const body = await request.json();
    url = body.url;
    competitorUrl = body.competitorUrl;
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  if (!url || typeof url !== 'string') {
    return NextResponse.json({ error: 'URL is required' }, { status: 400 });
  }

  if (!competitorUrl || typeof competitorUrl !== 'string') {
    return NextResponse.json({ error: 'Competitor URL is required' }, { status: 400 });
  }

  // Validate both URLs (SSRF prevention)
  const [yourValidation, competitorValidation] = await Promise.all([
    validateUrl(url),
    validateUrl(competitorUrl),
  ]);

  if (!yourValidation.valid) {
    return NextResponse.json({ error: `Your URL: ${yourValidation.error}` }, { status: 400 });
  }

  if (!competitorValidation.valid) {
    return NextResponse.json({ error: `Competitor URL: ${competitorValidation.error}` }, { status: 400 });
  }

  const normalizedUrl = yourValidation.normalizedUrl!;
  const normalizedCompetitorUrl = competitorValidation.normalizedUrl!;

  // Concurrency check
  if (!acquireConcurrency()) {
    return NextResponse.json(
      { error: 'Too many concurrent analyses. Please try again shortly.' },
      { status: 429 }
    );
  }

  let yourAuditId: number | undefined;
  let competitorAuditId: number | undefined;

  try {
    // Create site and audit records for both
    const yourDomain = new URL(normalizedUrl).hostname;
    const yourSite = findOrCreateSite(normalizedUrl, yourDomain);
    const yourAudit = createAudit(yourSite.id, normalizedUrl);
    yourAuditId = yourAudit.id;

    const competitorDomain = new URL(normalizedCompetitorUrl).hostname;
    const competitorSite = findOrCreateSite(normalizedCompetitorUrl, competitorDomain);
    const competitorAudit = createAudit(competitorSite.id, normalizedCompetitorUrl);
    competitorAuditId = competitorAudit.id;

    updateAuditRunning(yourAuditId);
    updateAuditRunning(competitorAuditId);

    // Fetch both pages in parallel
    let yourFetchResult, competitorFetchResult;
    try {
      [yourFetchResult, competitorFetchResult] = await Promise.all([
        fetchPage(normalizedUrl),
        fetchPage(normalizedCompetitorUrl),
      ]);
    } catch (error) {
      // Try to identify which URL failed
      const message = error instanceof Error ? error.message : 'Fetch failed';
      // Mark both as failed since Promise.all rejects on first failure
      if (yourAuditId) updateAuditFailed(yourAuditId, message);
      if (competitorAuditId) updateAuditFailed(competitorAuditId, message);
      return NextResponse.json(
        { error: `Failed to fetch one or both pages: ${message}` },
        { status: 500 }
      );
    }

    // Run analysis on both
    const yourAnalysis = runAnalysis(yourFetchResult);
    const competitorAnalysis = runAnalysis(competitorFetchResult);

    // Calculate scores
    const yourScores = calculateScores(yourAnalysis);
    const competitorScores = calculateScores(competitorAnalysis);

    // Build comparison
    const comparison = buildComparison(yourAnalysis, yourScores, competitorAnalysis, competitorScores);

    // Collect issues
    const yourIssues = [
      ...yourAnalysis.meta.issues,
      ...yourAnalysis.heading.issues,
      ...yourAnalysis.content.issues,
      ...yourAnalysis.image.issues,
      ...yourAnalysis.link.issues,
      ...yourAnalysis.technical.issues,
    ];

    const competitorIssues = [
      ...competitorAnalysis.meta.issues,
      ...competitorAnalysis.heading.issues,
      ...competitorAnalysis.content.issues,
      ...competitorAnalysis.image.issues,
      ...competitorAnalysis.link.issues,
      ...competitorAnalysis.technical.issues,
    ];

    // Persist results
    updateAuditCompleted(yourAuditId, {
      overall: yourScores.overall,
      meta: yourScores.categories.meta,
      heading: yourScores.categories.heading,
      content: yourScores.categories.content,
      image: yourScores.categories.image,
      link: yourScores.categories.link,
      technical: yourScores.categories.technical,
    },
      (yourAnalysis.meta.data.title as string) || null,
      (yourAnalysis.content.data.wordCount as number) || null,
      yourFetchResult.responseTimeMs
    );

    updateAuditCompleted(competitorAuditId, {
      overall: competitorScores.overall,
      meta: competitorScores.categories.meta,
      heading: competitorScores.categories.heading,
      content: competitorScores.categories.content,
      image: competitorScores.categories.image,
      link: competitorScores.categories.link,
      technical: competitorScores.categories.technical,
    },
      (competitorAnalysis.meta.data.title as string) || null,
      (competitorAnalysis.content.data.wordCount as number) || null,
      competitorFetchResult.responseTimeMs
    );

    insertIssues(yourAuditId, yourIssues);
    insertIssues(competitorAuditId, competitorIssues);

    // Create comparison record
    const comparisonRecord = createComparison(yourAuditId, competitorAuditId, comparison.overallDiff);
    const llmInsights = await generateComparisonInsights({
      yourUrl: normalizedUrl,
      competitorUrl: normalizedCompetitorUrl,
      yourScores,
      competitorScores,
      comparison,
    });
    if (llmInsights) {
      updateComparisonLlmInsights(comparisonRecord.id, llmInsights);
    }

    return NextResponse.json({
      comparisonId: comparisonRecord.id,
      your: {
        auditId: yourAuditId,
        url: normalizedUrl,
        scores: yourScores,
      },
      competitor: {
        auditId: competitorAuditId,
        url: normalizedCompetitorUrl,
        scores: competitorScores,
      },
      comparison,
      llmInsights,
      redirect: `/compare/${comparisonRecord.id}`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    if (yourAuditId) updateAuditFailed(yourAuditId, message);
    if (competitorAuditId) updateAuditFailed(competitorAuditId, message);

    return NextResponse.json(
      { error: 'Comparison failed. Please check both URLs and try again.' },
      { status: 500 }
    );
  } finally {
    releaseConcurrency();
  }
}
