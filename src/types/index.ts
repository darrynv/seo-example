export interface Site {
  id: number;
  url: string;
  domain: string;
  created_at: string;
}

export type LlmImpact = 'high' | 'medium' | 'low';
export type LlmEffort = 'high' | 'medium' | 'low';

export interface LlmActionItem {
  title: string;
  rationale: string;
  impact: LlmImpact;
  effort: LlmEffort;
  steps: string[];
}

export interface LlmInsights {
  summary: string;
  topActions: LlmActionItem[];
  quickWins: string[];
  risks: string[];
  confidence: number;
  model: string;
  generatedAt: string;
}

export interface Audit {
  id: number;
  site_id: number;
  url: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  overall_score: number | null;
  meta_score: number | null;
  heading_score: number | null;
  content_score: number | null;
  image_score: number | null;
  link_score: number | null;
  technical_score: number | null;
  page_title: string | null;
  word_count: number | null;
  response_time_ms: number | null;
  error_message: string | null;
  llm_insights: LlmInsights | null;
  created_at: string;
  completed_at: string | null;
}

export type IssueSeverity = 'critical' | 'warning' | 'info';

export type IssueCategory = 'meta' | 'heading' | 'content' | 'image' | 'link' | 'technical';

export interface Issue {
  id: number;
  audit_id: number;
  category: IssueCategory;
  severity: IssueSeverity;
  code: string;
  message: string;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface AnalyzerIssue {
  category: IssueCategory;
  severity: IssueSeverity;
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface AnalyzerResult {
  score: number;
  issues: AnalyzerIssue[];
  data: Record<string, unknown>;
}

export interface AnalysisResults {
  meta: AnalyzerResult;
  heading: AnalyzerResult;
  content: AnalyzerResult;
  image: AnalyzerResult;
  link: AnalyzerResult;
  technical: AnalyzerResult;
}

export interface ScoringResult {
  overall: number;
  categories: {
    meta: number;
    heading: number;
    content: number;
    image: number;
    link: number;
    technical: number;
  };
  recommendations: Recommendation[];
}

export interface Recommendation {
  priority: number;
  severity: IssueSeverity;
  category: IssueCategory;
  message: string;
  code: string;
}

export interface FetchResult {
  html: string;
  url: string;
  statusCode: number;
  contentType: string;
  responseTimeMs: number;
  headers: Record<string, string>;
}

export interface AuditDetail extends Audit {
  issues: Issue[];
  recommendations: Recommendation[];
  site: Site;
}

export interface ComparisonItem {
  auditId: number;
  url: string;
  scores: ScoringResult;
  analysis: AnalysisResults;
}

export interface ComparisonDiff {
  category: IssueCategory;
  label: string;
  yourScore: number;
  competitorScore: number;
  diff: number;
}

export interface ComparisonEntry {
  type: 'win' | 'loss' | 'tie';
  category: IssueCategory;
  message: string;
  code: string;
}

export interface ComparisonResult {
  your: ComparisonItem;
  competitor: ComparisonItem;
  comparison: {
    overallDiff: number;
    categoryDiffs: ComparisonDiff[];
    wins: ComparisonEntry[];
    losses: ComparisonEntry[];
    ties: ComparisonEntry[];
    elementComparisons: ElementComparison[];
  };
}

export interface ElementComparison {
  label: string;
  category: IssueCategory;
  yours: string | number | null;
  theirs: string | number | null;
  winner: 'yours' | 'theirs' | 'tie' | null;
}

export interface Comparison {
  id: number;
  your_audit_id: number;
  competitor_audit_id: number;
  overall_diff: number;
  llm_insights: LlmInsights | null;
  created_at: string;
}

export interface ComparisonDetail extends Comparison {
  yourAudit: Audit;
  competitorAudit: Audit;
}
