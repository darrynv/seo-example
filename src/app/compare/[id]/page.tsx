import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getComparisonById, getIssuesByAuditId } from '@/lib/db/queries';
import { calculateScores } from '@/lib/scoring/engine';
import { buildComparison } from '@/lib/scoring/comparator';
import type { AnalyzerIssue, AnalysisResults } from '@/types';
import ComparisonDashboard from '@/components/ComparisonDashboard';
import { parseStrictPositiveInt } from '@/lib/utils/request-parsing';

function rebuildAnalysisFromAudit(
  audit: { meta_score: number | null; heading_score: number | null; content_score: number | null; image_score: number | null; link_score: number | null; technical_score: number | null },
  issues: AnalyzerIssue[],
): AnalysisResults {
  const categoryKeys = ['meta', 'heading', 'content', 'image', 'link', 'technical'] as const;
  const scoreMap: Record<string, number | null> = {
    meta: audit.meta_score,
    heading: audit.heading_score,
    content: audit.content_score,
    image: audit.image_score,
    link: audit.link_score,
    technical: audit.technical_score,
  };

  return Object.fromEntries(
    categoryKeys.map(cat => [cat, {
      score: scoreMap[cat] ?? 0,
      issues: issues.filter(i => i.category === cat),
      data: {},
    }])
  ) as unknown as AnalysisResults;
}

export default async function ComparisonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const comparisonId = parseStrictPositiveInt(id);

  if (comparisonId === null) notFound();

  const comparisonDetail = getComparisonById(comparisonId);
  if (!comparisonDetail) notFound();

  const { yourAudit, competitorAudit } = comparisonDetail;

  // Get issues for both audits
  const yourIssuesRaw = getIssuesByAuditId(yourAudit.id);
  const competitorIssuesRaw = getIssuesByAuditId(competitorAudit.id);

  const yourIssues: AnalyzerIssue[] = yourIssuesRaw.map(i => ({
    category: i.category,
    severity: i.severity,
    code: i.code,
    message: i.message,
    details: i.details || undefined,
  }));

  const competitorIssues: AnalyzerIssue[] = competitorIssuesRaw.map(i => ({
    category: i.category,
    severity: i.severity,
    code: i.code,
    message: i.message,
    details: i.details || undefined,
  }));

  // Rebuild analysis results from stored data
  const yourAnalysis = rebuildAnalysisFromAudit(yourAudit, yourIssues);
  const competitorAnalysis = rebuildAnalysisFromAudit(competitorAudit, competitorIssues);

  const yourScores = calculateScores(yourAnalysis);
  const competitorScores = calculateScores(competitorAnalysis);

  const comparison = buildComparison(yourAnalysis, yourScores, competitorAnalysis, competitorScores);

  const yourHost = new URL(yourAudit.url).hostname;
  const theirHost = new URL(competitorAudit.url).hostname;

  return (
    <div>
      {/* Breadcrumb */}
      <nav className="mb-4 flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
        <Link href="/" className="rounded-full border border-border/75 px-3 py-1.5 transition-colors hover:text-foreground">Home</Link>
        <span>/</span>
        <Link href="/compare" className="rounded-full border border-border/75 px-3 py-1.5 transition-colors hover:text-foreground">Compare</Link>
        <span>/</span>
        <span className="truncate rounded-full border border-border/75 px-3 py-1.5 text-foreground max-w-xs">{yourHost} vs {theirHost}</span>
      </nav>

      <div className="panel-shell mb-6 p-5 sm:p-6">
        <h1 className="mb-1 text-2xl font-semibold sm:text-3xl">Page Comparison</h1>
        <p className="text-sm text-muted">
          <span>{yourAudit.url}</span>
          <span className="mx-2">vs</span>
          <span>{competitorAudit.url}</span>
          <span> &middot; {new Date(comparisonDetail.created_at).toLocaleString()}</span>
        </p>
      </div>

      <ComparisonDashboard
        yourAudit={yourAudit}
        competitorAudit={competitorAudit}
        yourScores={yourScores}
        competitorScores={competitorScores}
        comparison={comparison}
        llmInsights={comparisonDetail.llm_insights}
      />
    </div>
  );
}
