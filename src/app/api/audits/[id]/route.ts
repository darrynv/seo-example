import { NextRequest, NextResponse } from 'next/server';
import { getAuditById, getIssuesByAuditId, getSiteById } from '@/lib/db/queries';
import { calculateScores } from '@/lib/scoring/engine';
import type { Recommendation, AnalyzerIssue, AnalysisResults } from '@/types';
import { parseStrictPositiveInt } from '@/lib/utils/request-parsing';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auditId = parseStrictPositiveInt(id);

  if (auditId === null) {
    return NextResponse.json({ error: 'Invalid audit ID' }, { status: 400 });
  }

  try {
    const audit = getAuditById(auditId);
    if (!audit) {
      return NextResponse.json({ error: 'Audit not found' }, { status: 404 });
    }

    const site = getSiteById(audit.site_id);
    const issues = getIssuesByAuditId(auditId);

    // Re-derive recommendations from stored issues
    const analyzerIssues: AnalyzerIssue[] = issues.map(i => ({
      category: i.category,
      severity: i.severity,
      code: i.code,
      message: i.message,
      details: i.details || undefined,
    }));

    // Build a mock AnalysisResults to derive recommendations
    const categories = ['meta', 'heading', 'content', 'image', 'link', 'technical'] as const;
    const mockResults = Object.fromEntries(
      categories.map(cat => [cat, {
        score: audit[`${cat}_score` as keyof typeof audit] as number || 0,
        issues: analyzerIssues.filter(i => i.category === cat),
        data: {},
      }])
    );

    const scoring = calculateScores(mockResults as unknown as AnalysisResults);
    const recommendations: Recommendation[] = scoring.recommendations;

    return NextResponse.json({
      audit,
      site,
      issues,
      recommendations,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch audit details' },
      { status: 500 }
    );
  }
}
