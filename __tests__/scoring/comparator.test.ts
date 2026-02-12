import { buildComparison } from '@/lib/scoring/comparator';
import type { AnalysisResults, ScoringResult } from '@/types';

function makeAnalysis(overrides: Partial<Record<keyof AnalysisResults, Partial<AnalysisResults[keyof AnalysisResults]>>> = {}): AnalysisResults {
  const defaultCategory = { score: 100, issues: [], data: {} };
  return {
    meta: { ...defaultCategory, data: { title: 'Test Page', description: 'A test page' }, ...overrides.meta },
    heading: { ...defaultCategory, data: { h1Count: 1 }, ...overrides.heading },
    content: { ...defaultCategory, data: { wordCount: 500 }, ...overrides.content },
    image: { ...defaultCategory, data: { totalImages: 5 }, ...overrides.image },
    link: { ...defaultCategory, data: { internalCount: 10 }, ...overrides.link },
    technical: { ...defaultCategory, data: { responseTimeMs: 300 }, ...overrides.technical },
  };
}

function makeScores(overall: number, categories?: Partial<ScoringResult['categories']>): ScoringResult {
  return {
    overall,
    categories: {
      meta: 100,
      heading: 100,
      content: 100,
      image: 100,
      link: 100,
      technical: 100,
      ...categories,
    },
    recommendations: [],
  };
}

describe('buildComparison', () => {
  it('should produce zero diff and no wins/losses for identical pages', () => {
    const analysis = makeAnalysis();
    const scores = makeScores(100);

    const result = buildComparison(analysis, scores, analysis, scores);

    expect(result.overallDiff).toBe(0);
    expect(result.wins).toHaveLength(0);
    expect(result.losses).toHaveLength(0);
    expect(result.categoryDiffs.every(d => d.diff === 0)).toBe(true);
  });

  it('should show positive diff and correct wins when your page is better', () => {
    const yourAnalysis = makeAnalysis();
    const competitorAnalysis = makeAnalysis({
      meta: {
        score: 70,
        issues: [
          { category: 'meta', severity: 'critical', code: 'MISSING_TITLE', message: 'Missing title tag' },
          { category: 'meta', severity: 'warning', code: 'MISSING_DESCRIPTION', message: 'Missing meta description' },
        ],
        data: { title: null, description: null },
      },
    });

    const yourScores = makeScores(100);
    const competitorScores = makeScores(92, { meta: 70 });

    const result = buildComparison(yourAnalysis, yourScores, competitorAnalysis, competitorScores);

    expect(result.overallDiff).toBe(8);
    expect(result.wins.length).toBe(2);
    expect(result.wins.some(w => w.code === 'MISSING_TITLE')).toBe(true);
    expect(result.wins.some(w => w.code === 'MISSING_DESCRIPTION')).toBe(true);
    expect(result.losses).toHaveLength(0);
  });

  it('should show negative diff and correct losses when competitor page is better', () => {
    const yourAnalysis = makeAnalysis({
      content: {
        score: 60,
        issues: [
          { category: 'content', severity: 'warning', code: 'LOW_WORD_COUNT', message: 'Content is too short' },
        ],
        data: { wordCount: 100 },
      },
    });
    const competitorAnalysis = makeAnalysis();

    const yourScores = makeScores(92, { content: 60 });
    const competitorScores = makeScores(100);

    const result = buildComparison(yourAnalysis, yourScores, competitorAnalysis, competitorScores);

    expect(result.overallDiff).toBe(-8);
    expect(result.losses.length).toBe(1);
    expect(result.losses[0].code).toBe('LOW_WORD_COUNT');
    expect(result.wins).toHaveLength(0);
  });

  it('should handle edge case where one page has no issues', () => {
    const cleanAnalysis = makeAnalysis();
    const issueAnalysis = makeAnalysis({
      meta: {
        score: 70,
        issues: [
          { category: 'meta', severity: 'warning', code: 'SHORT_TITLE', message: 'Title is too short' },
        ],
        data: { title: 'Hi' },
      },
      technical: {
        score: 80,
        issues: [
          { category: 'technical', severity: 'info', code: 'SLOW_RESPONSE', message: 'Slow response time' },
        ],
        data: { responseTimeMs: 2000 },
      },
    });

    const cleanScores = makeScores(100);
    const issueScores = makeScores(85, { meta: 70, technical: 80 });

    // Clean page vs issue page: clean page should win
    const result = buildComparison(cleanAnalysis, cleanScores, issueAnalysis, issueScores);

    expect(result.overallDiff).toBe(15);
    expect(result.wins.length).toBe(2);
    expect(result.losses).toHaveLength(0);
  });

  it('should correctly identify ties when both pages share the same issue', () => {
    const sharedIssue = { category: 'meta' as const, severity: 'warning' as const, code: 'MISSING_OG_IMAGE', message: 'Missing og:image tag' };
    const analysis = makeAnalysis({
      meta: {
        score: 90,
        issues: [sharedIssue],
        data: { title: 'Test' },
      },
    });
    const scores = makeScores(98, { meta: 90 });

    const result = buildComparison(analysis, scores, analysis, scores);

    expect(result.ties.length).toBe(1);
    expect(result.ties[0].code).toBe('MISSING_OG_IMAGE');
    expect(result.wins).toHaveLength(0);
    expect(result.losses).toHaveLength(0);
  });

  it('should produce correct category diffs', () => {
    const analysis = makeAnalysis();
    const yourScores = makeScores(90, { meta: 95, heading: 80, content: 70, image: 100, link: 90, technical: 85 });
    const competitorScores = makeScores(85, { meta: 80, heading: 90, content: 80, image: 90, link: 85, technical: 80 });

    const result = buildComparison(analysis, yourScores, analysis, competitorScores);

    expect(result.overallDiff).toBe(5);
    const metaDiff = result.categoryDiffs.find(d => d.category === 'meta');
    expect(metaDiff?.diff).toBe(15);
    const headingDiff = result.categoryDiffs.find(d => d.category === 'heading');
    expect(headingDiff?.diff).toBe(-10);
    const contentDiff = result.categoryDiffs.find(d => d.category === 'content');
    expect(contentDiff?.diff).toBe(-10);
    expect(result.categoryDiffs).toHaveLength(6);
  });

  it('should generate element comparisons with correct winners', () => {
    const yourAnalysis = makeAnalysis({
      content: { score: 100, issues: [], data: { wordCount: 1000 } },
      heading: { score: 100, issues: [], data: { h1Count: 1 } },
    });
    const competitorAnalysis = makeAnalysis({
      content: { score: 80, issues: [], data: { wordCount: 300 } },
      heading: { score: 80, issues: [], data: { h1Count: 3 } },
    });

    const yourScores = makeScores(100);
    const competitorScores = makeScores(90, { content: 80, heading: 80 });

    const result = buildComparison(yourAnalysis, yourScores, competitorAnalysis, competitorScores);

    const wordCountComp = result.elementComparisons.find(e => e.label === 'Word Count');
    expect(wordCountComp?.yours).toBe(1000);
    expect(wordCountComp?.theirs).toBe(300);
    expect(wordCountComp?.winner).toBe('yours');

    const h1Comp = result.elementComparisons.find(e => e.label === 'H1 Tags');
    expect(h1Comp?.yours).toBe(1);
    expect(h1Comp?.theirs).toBe(3);
    expect(h1Comp?.winner).toBe('yours'); // 1 H1 is ideal
  });
});
