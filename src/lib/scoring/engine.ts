import type { AnalysisResults, ScoringResult, Recommendation, AnalyzerIssue, IssueCategory } from '@/types';

const CATEGORY_WEIGHTS: Record<IssueCategory, number> = {
  meta: 0.25,
  technical: 0.20,
  content: 0.20,
  heading: 0.15,
  image: 0.10,
  link: 0.10,
};

const SEVERITY_ORDER: Record<string, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

export function calculateScores(results: AnalysisResults): ScoringResult {
  const categories = {
    meta: results.meta.score,
    heading: results.heading.score,
    content: results.content.score,
    image: results.image.score,
    link: results.link.score,
    technical: results.technical.score,
  };

  // Weighted average
  let overall = 0;
  for (const [cat, score] of Object.entries(categories)) {
    overall += score * CATEGORY_WEIGHTS[cat as IssueCategory];
  }
  overall = Math.round(overall);

  // Collect all issues for recommendations
  const allIssues: AnalyzerIssue[] = [
    ...results.meta.issues,
    ...results.heading.issues,
    ...results.content.issues,
    ...results.image.issues,
    ...results.link.issues,
    ...results.technical.issues,
  ];

  // Sort by severity, then by category weight (descending)
  const sorted = allIssues.sort((a, b) => {
    const sevDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (sevDiff !== 0) return sevDiff;
    return CATEGORY_WEIGHTS[b.category] - CATEGORY_WEIGHTS[a.category];
  });

  const recommendations: Recommendation[] = sorted.map((issue, index) => ({
    priority: index + 1,
    severity: issue.severity,
    category: issue.category,
    message: issue.message,
    code: issue.code,
  }));

  return { overall, categories, recommendations };
}
