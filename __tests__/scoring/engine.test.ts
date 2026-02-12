import { calculateScores } from '@/lib/scoring/engine';
import type { AnalysisResults, AnalyzerResult, IssueCategory, IssueSeverity } from '@/types';

function makeResult(score: number, issues: AnalyzerResult['issues'] = []): AnalyzerResult {
  return { score, issues, data: {} };
}

function makeIssue(
  category: IssueCategory,
  severity: IssueSeverity,
  code = 'TEST_CODE',
  message = 'Test issue'
) {
  return { category, severity, code, message };
}

function makeAllResults(scores: Record<IssueCategory, number>, issues: AnalyzerResult['issues'] = []): AnalysisResults {
  return {
    meta: makeResult(scores.meta, issues.filter(i => i.category === 'meta')),
    heading: makeResult(scores.heading, issues.filter(i => i.category === 'heading')),
    content: makeResult(scores.content, issues.filter(i => i.category === 'content')),
    image: makeResult(scores.image, issues.filter(i => i.category === 'image')),
    link: makeResult(scores.link, issues.filter(i => i.category === 'link')),
    technical: makeResult(scores.technical, issues.filter(i => i.category === 'technical')),
  };
}

describe('calculateScores', () => {
  it('returns overall 100 when all category scores are 100', () => {
    const results = makeAllResults({
      meta: 100,
      heading: 100,
      content: 100,
      image: 100,
      link: 100,
      technical: 100,
    });

    const scoring = calculateScores(results);

    expect(scoring.overall).toBe(100);
    expect(scoring.categories.meta).toBe(100);
    expect(scoring.categories.heading).toBe(100);
    expect(scoring.categories.content).toBe(100);
    expect(scoring.categories.image).toBe(100);
    expect(scoring.categories.link).toBe(100);
    expect(scoring.categories.technical).toBe(100);
  });

  it('returns overall 0 when all category scores are 0', () => {
    const results = makeAllResults({
      meta: 0,
      heading: 0,
      content: 0,
      image: 0,
      link: 0,
      technical: 0,
    });

    const scoring = calculateScores(results);

    expect(scoring.overall).toBe(0);
  });

  it('calculates a weighted average using correct weights', () => {
    // Weights: meta 25%, technical 20%, content 20%, heading 15%, image 10%, link 10%
    const results = makeAllResults({
      meta: 80,       // 80 * 0.25 = 20
      technical: 60,  // 60 * 0.20 = 12
      content: 70,    // 70 * 0.20 = 14
      heading: 90,    // 90 * 0.15 = 13.5
      image: 50,      // 50 * 0.10 = 5
      link: 40,       // 40 * 0.10 = 4
    });
    // Total = 20 + 12 + 14 + 13.5 + 5 + 4 = 68.5 → rounds to 69

    const scoring = calculateScores(results);

    expect(scoring.overall).toBe(69);
  });

  it('rounds the weighted average to the nearest integer', () => {
    const results = makeAllResults({
      meta: 100,      // 100 * 0.25 = 25
      technical: 100, // 100 * 0.20 = 20
      content: 100,   // 100 * 0.20 = 20
      heading: 100,   // 100 * 0.15 = 15
      image: 100,     // 100 * 0.10 = 10
      link: 95,       // 95  * 0.10 = 9.5
    });
    // Total = 25 + 20 + 20 + 15 + 10 + 9.5 = 99.5 → rounds to 100

    const scoring = calculateScores(results);

    expect(scoring.overall).toBe(100);
  });

  it('returns empty recommendations when there are no issues', () => {
    const results = makeAllResults({
      meta: 100,
      heading: 100,
      content: 100,
      image: 100,
      link: 100,
      technical: 100,
    });

    const scoring = calculateScores(results);

    expect(scoring.recommendations).toEqual([]);
  });

  it('sorts recommendations by severity (critical first, then warning, then info)', () => {
    const issues = [
      makeIssue('link', 'info', 'INFO_1', 'Info issue'),
      makeIssue('meta', 'critical', 'CRIT_1', 'Critical issue'),
      makeIssue('content', 'warning', 'WARN_1', 'Warning issue'),
    ];

    const results: AnalysisResults = {
      meta: makeResult(50, [issues[1]]),
      heading: makeResult(100),
      content: makeResult(70, [issues[2]]),
      image: makeResult(100),
      link: makeResult(90, [issues[0]]),
      technical: makeResult(100),
    };

    const scoring = calculateScores(results);

    expect(scoring.recommendations).toHaveLength(3);
    expect(scoring.recommendations[0].severity).toBe('critical');
    expect(scoring.recommendations[0].code).toBe('CRIT_1');
    expect(scoring.recommendations[1].severity).toBe('warning');
    expect(scoring.recommendations[1].code).toBe('WARN_1');
    expect(scoring.recommendations[2].severity).toBe('info');
    expect(scoring.recommendations[2].code).toBe('INFO_1');
  });

  it('breaks severity ties by category weight (higher weight first)', () => {
    // meta weight 0.25 > content weight 0.20 > image weight 0.10
    const issues = [
      makeIssue('image', 'warning', 'IMG_WARN', 'Image warning'),
      makeIssue('meta', 'warning', 'META_WARN', 'Meta warning'),
      makeIssue('content', 'warning', 'CONTENT_WARN', 'Content warning'),
    ];

    const results: AnalysisResults = {
      meta: makeResult(80, [issues[1]]),
      heading: makeResult(100),
      content: makeResult(80, [issues[2]]),
      image: makeResult(80, [issues[0]]),
      link: makeResult(100),
      technical: makeResult(100),
    };

    const scoring = calculateScores(results);

    expect(scoring.recommendations).toHaveLength(3);
    expect(scoring.recommendations[0].category).toBe('meta');
    expect(scoring.recommendations[1].category).toBe('content');
    expect(scoring.recommendations[2].category).toBe('image');
  });

  it('assigns sequential priority numbers to recommendations', () => {
    const issues = [
      makeIssue('meta', 'critical', 'C1', 'First'),
      makeIssue('meta', 'warning', 'W1', 'Second'),
      makeIssue('meta', 'info', 'I1', 'Third'),
    ];

    const results: AnalysisResults = {
      meta: makeResult(50, issues),
      heading: makeResult(100),
      content: makeResult(100),
      image: makeResult(100),
      link: makeResult(100),
      technical: makeResult(100),
    };

    const scoring = calculateScores(results);

    expect(scoring.recommendations[0].priority).toBe(1);
    expect(scoring.recommendations[1].priority).toBe(2);
    expect(scoring.recommendations[2].priority).toBe(3);
  });

  it('preserves issue code and message in recommendations', () => {
    const issues = [
      makeIssue('technical', 'critical', 'SLOW_TTFB', 'Time to first byte is too slow'),
    ];

    const results: AnalysisResults = {
      meta: makeResult(100),
      heading: makeResult(100),
      content: makeResult(100),
      image: makeResult(100),
      link: makeResult(100),
      technical: makeResult(60, issues),
    };

    const scoring = calculateScores(results);

    expect(scoring.recommendations[0]).toEqual({
      priority: 1,
      severity: 'critical',
      category: 'technical',
      message: 'Time to first byte is too slow',
      code: 'SLOW_TTFB',
    });
  });
});
