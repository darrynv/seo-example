import { NextRequest, NextResponse } from 'next/server';
import { validateUrl } from '@/lib/security/url-validator';
import { checkRateLimit, acquireConcurrency, releaseConcurrency } from '@/lib/security/rate-limiter';
import { fetchPage } from '@/lib/crawler/fetcher';
import { runAnalysis } from '@/lib/analyzers';
import { calculateScores } from '@/lib/scoring/engine';
import { findOrCreateSite, createAudit, updateAuditRunning, updateAuditCompleted, updateAuditFailed, insertIssues, updateAuditLlmInsights } from '@/lib/db/queries';
import { getClientIp } from '@/lib/security/client-ip';
import { generateAuditInsights } from '@/lib/llm/insights';

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);

  // Rate limiting
  const rateCheck = checkRateLimit(ip);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: rateCheck.error },
      { status: 429, headers: rateCheck.retryAfterMs ? { 'Retry-After': String(Math.ceil(rateCheck.retryAfterMs / 1000)) } : {} }
    );
  }

  // Parse body
  let url: string;
  try {
    const body = await request.json();
    url = body.url;
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  if (!url || typeof url !== 'string') {
    return NextResponse.json({ error: 'URL is required' }, { status: 400 });
  }

  // Validate URL (SSRF prevention)
  const validation = await validateUrl(url);
  if (!validation.valid) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const normalizedUrl = validation.normalizedUrl!;

  // Concurrency check
  if (!acquireConcurrency()) {
    return NextResponse.json(
      { error: 'Too many concurrent analyses. Please try again shortly.' },
      { status: 429 }
    );
  }

  let auditId: number | undefined;

  try {
    // Create site and audit records
    const domain = new URL(normalizedUrl).hostname;
    const site = findOrCreateSite(normalizedUrl, domain);
    const audit = createAudit(site.id, normalizedUrl);
    auditId = audit.id;

    updateAuditRunning(auditId);

    // Fetch the page
    const fetchResult = await fetchPage(normalizedUrl);

    // Run analysis
    const analysisResults = runAnalysis(fetchResult);

    // Calculate scores
    const scoring = calculateScores(analysisResults);

    // Collect all issues
    const allIssues = [
      ...analysisResults.meta.issues,
      ...analysisResults.heading.issues,
      ...analysisResults.content.issues,
      ...analysisResults.image.issues,
      ...analysisResults.link.issues,
      ...analysisResults.technical.issues,
    ];
    const pageTitle = (analysisResults.meta.data.title as string) || null;
    const wordCount = (analysisResults.content.data.wordCount as number) || null;

    const llmInsights = await generateAuditInsights({
      url: normalizedUrl,
      pageTitle,
      wordCount,
      responseTimeMs: fetchResult.responseTimeMs,
      scoring,
      issues: allIssues,
    });

    // Persist results
    updateAuditCompleted(auditId, {
      overall: scoring.overall,
      meta: scoring.categories.meta,
      heading: scoring.categories.heading,
      content: scoring.categories.content,
      image: scoring.categories.image,
      link: scoring.categories.link,
      technical: scoring.categories.technical,
    },
      pageTitle,
      wordCount,
      fetchResult.responseTimeMs
    );

    insertIssues(auditId, allIssues);
    if (llmInsights) {
      updateAuditLlmInsights(auditId, llmInsights);
    }

    return NextResponse.json({
      auditId,
      url: normalizedUrl,
      scores: scoring,
      llmInsights,
      redirect: `/audit/${auditId}`,
    });
  } catch (error) {
    if (auditId) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      updateAuditFailed(auditId, message);
    }

    return NextResponse.json(
      { error: 'Analysis failed. Please check the URL and try again.' },
      { status: 500 }
    );
  } finally {
    releaseConcurrency();
  }
}
