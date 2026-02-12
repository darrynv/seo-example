import type {
  AnalyzerIssue,
  LlmActionItem,
  LlmEffort,
  LlmImpact,
  LlmInsights,
  Recommendation,
  ScoringResult,
} from '@/types';
import type { ComparisonOutput } from '@/lib/scoring/comparator';
import { getLlmConfig } from './config';
import { generateGeminiJson } from './gemini-client';

const SYSTEM_INSTRUCTION = [
  'You are an SEO audit assistant.',
  'Only use the provided structured input.',
  'Return strict JSON only, with no markdown or commentary.',
  'Never include keys other than the requested schema.',
].join(' ');

const MAX_TEXT_LENGTH = 280;

function truncate(value: string, maxLength: number = MAX_TEXT_LENGTH): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, Math.max(maxLength - 3, 0))}...`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toStringArray(value: unknown, maxItems: number): string[] {
  if (!Array.isArray(value)) return [];

  const result: string[] = [];
  for (const entry of value) {
    if (typeof entry === 'string') {
      const normalized = entry.trim();
      if (normalized.length > 0) {
        result.push(truncate(normalized));
      }
    }
    if (result.length >= maxItems) break;
  }
  return result;
}

function normalizeImpact(value: unknown): LlmImpact {
  if (value === 'high' || value === 'medium' || value === 'low') {
    return value;
  }
  return 'medium';
}

function normalizeEffort(value: unknown): LlmEffort {
  if (value === 'high' || value === 'medium' || value === 'low') {
    return value;
  }
  return 'medium';
}

function toConfidence(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0.5;
  }
  return Math.max(0, Math.min(1, Number(value.toFixed(2))));
}

function parseActionItem(value: unknown): LlmActionItem | null {
  if (!isRecord(value)) return null;

  const title = typeof value.title === 'string' ? value.title.trim() : '';
  const rationale = typeof value.rationale === 'string' ? value.rationale.trim() : '';
  const steps = toStringArray(value.steps, 5);

  if (!title || !rationale || steps.length === 0) {
    return null;
  }

  return {
    title: truncate(title, 120),
    rationale: truncate(rationale),
    impact: normalizeImpact(value.impact),
    effort: normalizeEffort(value.effort),
    steps,
  };
}

function parseInsights(raw: unknown, model: string, maxActions: number): LlmInsights | null {
  if (!isRecord(raw)) {
    return null;
  }

  const summary = typeof raw.summary === 'string' ? raw.summary.trim() : '';
  if (!summary) {
    return null;
  }

  const topActionsRaw = Array.isArray(raw.topActions) ? raw.topActions : [];
  const topActions: LlmActionItem[] = [];
  for (const candidate of topActionsRaw) {
    const parsed = parseActionItem(candidate);
    if (parsed) {
      topActions.push(parsed);
    }
    if (topActions.length >= maxActions) break;
  }

  return {
    summary: truncate(summary),
    topActions,
    quickWins: toStringArray(raw.quickWins, 5),
    risks: toStringArray(raw.risks, 5),
    confidence: toConfidence(raw.confidence),
    model,
    generatedAt: new Date().toISOString(),
  };
}

function summarizeIssues(issues: AnalyzerIssue[], maxIssues: number): Array<Record<string, unknown>> {
  return issues.slice(0, maxIssues).map(issue => ({
    category: issue.category,
    severity: issue.severity,
    code: issue.code,
    message: truncate(issue.message),
  }));
}

function summarizeRecommendations(recommendations: Recommendation[], maxItems: number): Array<Record<string, unknown>> {
  return recommendations.slice(0, maxItems).map(rec => ({
    priority: rec.priority,
    category: rec.category,
    severity: rec.severity,
    message: truncate(rec.message),
  }));
}

function buildAuditPrompt(
  input: AuditInsightsInput,
  maxActions: number,
  maxIssues: number
): string {
  const compactInput = {
    url: input.url,
    pageTitle: input.pageTitle ?? null,
    metrics: {
      overallScore: input.scoring.overall,
      categoryScores: input.scoring.categories,
      wordCount: input.wordCount ?? null,
      responseTimeMs: input.responseTimeMs ?? null,
    },
    issues: summarizeIssues(input.issues, maxIssues),
    recommendations: summarizeRecommendations(input.scoring.recommendations, maxIssues),
  };

  return [
    'Create concise SEO implementation insights.',
    `Return JSON with exactly this shape: {"summary": string, "topActions": [{"title": string, "rationale": string, "impact": "high"|"medium"|"low", "effort": "high"|"medium"|"low", "steps": string[]}], "quickWins": string[], "risks": string[], "confidence": number}.`,
    `Limit topActions to at most ${maxActions}.`,
    'Each step must be actionable and specific.',
    'Input:',
    JSON.stringify(compactInput),
  ].join('\n');
}

function buildComparisonPrompt(
  input: ComparisonInsightsInput,
  maxActions: number,
  maxIssues: number
): string {
  const compactInput = {
    yourUrl: input.yourUrl,
    competitorUrl: input.competitorUrl,
    scores: {
      yourOverall: input.yourScores.overall,
      competitorOverall: input.competitorScores.overall,
      overallDiff: input.comparison.overallDiff,
      categoryDiffs: input.comparison.categoryDiffs,
    },
    wins: input.comparison.wins.slice(0, maxIssues).map(item => ({
      category: item.category,
      message: truncate(item.message),
    })),
    losses: input.comparison.losses.slice(0, maxIssues).map(item => ({
      category: item.category,
      message: truncate(item.message),
    })),
    ties: input.comparison.ties.slice(0, maxIssues).map(item => ({
      category: item.category,
      message: truncate(item.message),
    })),
  };

  return [
    'Create SEO comparison insights focused on outperforming the competitor.',
    `Return JSON with exactly this shape: {"summary": string, "topActions": [{"title": string, "rationale": string, "impact": "high"|"medium"|"low", "effort": "high"|"medium"|"low", "steps": string[]}], "quickWins": string[], "risks": string[], "confidence": number}.`,
    `Limit topActions to at most ${maxActions}.`,
    'Prefer actions that improve weak categories and close score gaps.',
    'Input:',
    JSON.stringify(compactInput),
  ].join('\n');
}

async function generateInsights(prompt: string): Promise<LlmInsights | null> {
  const config = getLlmConfig();
  if (!config.enabled) {
    return null;
  }

  try {
    const raw = await generateGeminiJson(config, prompt, SYSTEM_INSTRUCTION);
    return parseInsights(raw, config.model, config.maxActions);
  } catch (error) {
    console.warn('LLM insights generation failed:', error);
    return null;
  }
}

export interface AuditInsightsInput {
  url: string;
  pageTitle?: string | null;
  wordCount?: number | null;
  responseTimeMs?: number | null;
  scoring: ScoringResult;
  issues: AnalyzerIssue[];
}

export interface ComparisonInsightsInput {
  yourUrl: string;
  competitorUrl: string;
  yourScores: ScoringResult;
  competitorScores: ScoringResult;
  comparison: ComparisonOutput;
}

export async function generateAuditInsights(input: AuditInsightsInput): Promise<LlmInsights | null> {
  const config = getLlmConfig();
  if (!config.enabled) return null;
  const prompt = buildAuditPrompt(input, config.maxActions, config.maxIssues);
  return generateInsights(prompt);
}

export async function generateComparisonInsights(input: ComparisonInsightsInput): Promise<LlmInsights | null> {
  const config = getLlmConfig();
  if (!config.enabled) return null;
  const prompt = buildComparisonPrompt(input, config.maxActions, config.maxIssues);
  return generateInsights(prompt);
}
