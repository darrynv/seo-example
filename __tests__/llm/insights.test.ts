import type { AnalyzerIssue, ScoringResult } from '@/types';

jest.mock('@/lib/llm/config', () => ({
  getLlmConfig: jest.fn(),
}));

jest.mock('@/lib/llm/gemini-client', () => ({
  generateGeminiJson: jest.fn(),
}));

import { getLlmConfig } from '@/lib/llm/config';
import { generateGeminiJson } from '@/lib/llm/gemini-client';
import { generateAuditInsights, generateComparisonInsights } from '@/lib/llm/insights';

const mockGetLlmConfig = getLlmConfig as jest.MockedFunction<typeof getLlmConfig>;
const mockGenerateGeminiJson = generateGeminiJson as jest.MockedFunction<typeof generateGeminiJson>;

const scoring: ScoringResult = {
  overall: 78,
  categories: {
    meta: 80,
    heading: 75,
    content: 70,
    image: 82,
    link: 84,
    technical: 77,
  },
  recommendations: [
    { priority: 1, severity: 'critical', category: 'content', message: 'Thin content', code: 'THIN_CONTENT' },
  ],
};

const issues: AnalyzerIssue[] = [
  { category: 'content', severity: 'critical', code: 'THIN_CONTENT', message: 'Thin content' },
];

describe('LLM insights generation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns null when disabled', async () => {
    mockGetLlmConfig.mockReturnValue({
      enabled: false,
      apiKey: null,
      model: 'gemini-2.5-flash-lite',
      timeoutMs: 5000,
      maxIssues: 10,
      maxActions: 3,
      disabledReason: 'disabled',
    });

    const result = await generateAuditInsights({
      url: 'https://example.com',
      scoring,
      issues,
    });

    expect(result).toBeNull();
    expect(mockGenerateGeminiJson).not.toHaveBeenCalled();
  });

  it('parses and normalizes valid response', async () => {
    mockGetLlmConfig.mockReturnValue({
      enabled: true,
      apiKey: 'test-key',
      model: 'gemini-2.5-flash-lite',
      timeoutMs: 5000,
      maxIssues: 10,
      maxActions: 3,
      disabledReason: null,
    });

    mockGenerateGeminiJson.mockResolvedValue({
      summary: 'Improve content and metadata',
      topActions: [
        {
          title: 'Expand content',
          rationale: 'Word count is too low',
          impact: 'high',
          effort: 'medium',
          steps: ['Add 300 words', 'Cover key questions'],
        },
      ],
      quickWins: ['Add better meta description'],
      risks: ['Over-optimizing keywords'],
      confidence: 0.89,
    });

    const result = await generateAuditInsights({
      url: 'https://example.com',
      scoring,
      issues,
    });

    expect(result).not.toBeNull();
    expect(result?.summary).toContain('Improve content');
    expect(result?.topActions).toHaveLength(1);
    expect(result?.confidence).toBe(0.89);
    expect(result?.model).toBe('gemini-2.5-flash-lite');
  });

  it('returns null for invalid schema response', async () => {
    mockGetLlmConfig.mockReturnValue({
      enabled: true,
      apiKey: 'test-key',
      model: 'gemini-2.5-flash-lite',
      timeoutMs: 5000,
      maxIssues: 10,
      maxActions: 3,
      disabledReason: null,
    });

    mockGenerateGeminiJson.mockResolvedValue({ invalid: true });

    const result = await generateAuditInsights({
      url: 'https://example.com',
      scoring,
      issues,
    });

    expect(result).toBeNull();
  });

  it('generates comparison insights with same schema', async () => {
    mockGetLlmConfig.mockReturnValue({
      enabled: true,
      apiKey: 'test-key',
      model: 'gemini-2.5-flash-lite',
      timeoutMs: 5000,
      maxIssues: 10,
      maxActions: 3,
      disabledReason: null,
    });

    mockGenerateGeminiJson.mockResolvedValue({
      summary: 'You lead in links but lag in content depth',
      topActions: [
        {
          title: 'Expand topic coverage',
          rationale: 'Competitor has higher content score',
          impact: 'high',
          effort: 'high',
          steps: ['Add missing sections'],
        },
      ],
      quickWins: ['Tighten title tags'],
      risks: ['Ignoring technical debt'],
      confidence: 0.74,
    });

    const result = await generateComparisonInsights({
      yourUrl: 'https://example.com',
      competitorUrl: 'https://competitor.com',
      yourScores: scoring,
      competitorScores: { ...scoring, overall: 82 },
      comparison: {
        overallDiff: -4,
        categoryDiffs: [],
        wins: [],
        losses: [],
        ties: [],
        elementComparisons: [],
      },
    });

    expect(result).not.toBeNull();
    expect(result?.quickWins[0]).toContain('title');
  });
});
