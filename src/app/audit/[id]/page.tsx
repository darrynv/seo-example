import { notFound } from 'next/navigation';
import Link from 'next/link';
import AuditDashboard from '@/components/AuditDashboard';
import { getAuditById, getIssuesByAuditId, getSiteById } from '@/lib/db/queries';
import { calculateScores } from '@/lib/scoring/engine';
import type { AnalyzerIssue, AnalysisResults } from '@/types';
import { parseStrictPositiveInt } from '@/lib/utils/request-parsing';

export default async function AuditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auditId = parseStrictPositiveInt(id);

  if (auditId === null) notFound();

  const audit = getAuditById(auditId);
  if (!audit) notFound();

  const site = getSiteById(audit.site_id);
  const issues = getIssuesByAuditId(auditId);

  // Re-derive recommendations and data from issues
  const analyzerIssues: AnalyzerIssue[] = issues.map(i => ({
    category: i.category,
    severity: i.severity,
    code: i.code,
    message: i.message,
    details: i.details || undefined,
  }));

  const scoreMap: Record<string, number | null> = {
    meta: audit.meta_score,
    heading: audit.heading_score,
    content: audit.content_score,
    image: audit.image_score,
    link: audit.link_score,
    technical: audit.technical_score,
  };
  const categoryKeys = ['meta', 'heading', 'content', 'image', 'link', 'technical'] as const;
  const mockResults = Object.fromEntries(
    categoryKeys.map(cat => [cat, {
      score: scoreMap[cat] ?? 0,
      issues: analyzerIssues.filter(i => i.category === cat),
      data: {},
    }])
  ) as unknown as AnalysisResults;

  const scoring = calculateScores(mockResults);

  // Build meta data from issues (best effort from stored data)
  const metaIssues = issues.filter(i => i.category === 'meta');
  const metaData: Record<string, unknown> = {
    title: audit.page_title,
    description: null,
    canonical: null,
    viewport: null,
    charset: !metaIssues.some(i => i.code === 'MISSING_CHARSET'),
    lang: null,
    ogTitle: null,
    ogDescription: null,
    ogImage: null,
  };

  const headingData: Record<string, unknown> = {
    headings: [],
    totalCount: 0,
    h1Count: 0,
  };

  const contentData: Record<string, unknown> = {
    wordCount: audit.word_count || 0,
    paragraphCount: 0,
    topKeywords: [],
  };

  const technicalData: Record<string, unknown> = {
    isHttps: !issues.some(i => i.code === 'NO_HTTPS'),
    hasDoctype: !issues.some(i => i.code === 'MISSING_DOCTYPE'),
    hasViewport: !issues.some(i => i.code === 'MISSING_VIEWPORT'),
    hasStructuredData: !issues.some(i => i.code === 'NO_STRUCTURED_DATA'),
    hasFavicon: !issues.some(i => i.code === 'MISSING_FAVICON'),
    responseTimeMs: audit.response_time_ms,
    robotsDirective: null,
  };

  const pageTitle = audit.page_title || 'SEO Audit';
  const domain = site?.domain || new URL(audit.url).hostname;

  return (
    <div>
      {/* Breadcrumb */}
      <nav className="mb-4 flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
        <Link href="/" className="rounded-full border border-border/75 px-3 py-1.5 transition-colors hover:text-foreground">Home</Link>
        <span>/</span>
        <span className="truncate rounded-full border border-border/75 px-3 py-1.5 text-foreground max-w-xs">{domain}</span>
      </nav>

      <div className="panel-shell mb-6 p-5 sm:p-6">
        <h1 className="mb-1 text-2xl font-semibold sm:text-3xl">
          {pageTitle}
        </h1>
        <p className="text-sm text-muted">
          {audit.url}
          {site && <span> &middot; {site.domain}</span>}
          <span> &middot; {new Date(audit.created_at).toLocaleString()}</span>
          {audit.response_time_ms && <span> &middot; {audit.response_time_ms}ms</span>}
        </p>
      </div>

      {audit.status === 'failed' ? (
        <div className="bg-danger-soft border border-danger-border rounded-xl p-6 text-center">
          <p className="text-danger-text font-medium">Analysis Failed</p>
          <p className="text-sm text-muted mt-1">{audit.error_message || 'An error occurred during analysis'}</p>
        </div>
      ) : (
        <AuditDashboard
          audit={audit}
          issues={issues}
          recommendations={scoring.recommendations}
          metaData={metaData}
          headingData={headingData}
          contentData={contentData}
          technicalData={technicalData}
          llmInsights={audit.llm_insights}
        />
      )}
    </div>
  );
}
