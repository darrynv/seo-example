import type { AnalyzerContext } from './types';
import type { AnalyzerResult, AnalyzerIssue } from '@/types';

interface HeadingInfo {
  level: number;
  text: string;
}

export function analyzeHeadings(ctx: AnalyzerContext): AnalyzerResult {
  const { $ } = ctx;
  const issues: AnalyzerIssue[] = [];

  const headings: HeadingInfo[] = [];
  $('h1, h2, h3, h4, h5, h6').each((_, el) => {
    const tag = $(el).prop('tagName')?.toLowerCase() || '';
    const level = parseInt(tag.replace('h', ''), 10);
    const text = $(el).text().trim();
    headings.push({ level, text });
  });

  // Check H1 presence
  const h1s = headings.filter(h => h.level === 1);
  if (h1s.length === 0) {
    issues.push({ category: 'heading', severity: 'critical', code: 'MISSING_H1', message: 'Page is missing an H1 heading' });
  } else if (h1s.length > 1) {
    issues.push({ category: 'heading', severity: 'warning', code: 'MULTIPLE_H1', message: `Page has ${h1s.length} H1 headings. Use only one H1 per page.`, details: { h1s: h1s.map(h => h.text) } });
  }

  // Check for empty headings
  const emptyHeadings = headings.filter(h => !h.text);
  if (emptyHeadings.length > 0) {
    issues.push({ category: 'heading', severity: 'warning', code: 'EMPTY_HEADING', message: `Found ${emptyHeadings.length} empty heading(s)`, details: { count: emptyHeadings.length } });
  }

  // Check heading hierarchy (skipped levels)
  for (let i = 1; i < headings.length; i++) {
    const prev = headings[i - 1].level;
    const curr = headings[i].level;
    if (curr > prev + 1) {
      issues.push({
        category: 'heading',
        severity: 'warning',
        code: 'SKIPPED_HEADING_LEVEL',
        message: `Heading level skipped from H${prev} to H${curr}`,
        details: { from: prev, to: curr, text: headings[i].text },
      });
    }
  }

  // Check if first heading is not H1
  if (headings.length > 0 && headings[0].level !== 1) {
    issues.push({ category: 'heading', severity: 'warning', code: 'FIRST_HEADING_NOT_H1', message: `First heading is H${headings[0].level} instead of H1` });
  }

  // Check for very long headings
  for (const h of headings) {
    if (h.text.length > 100) {
      issues.push({
        category: 'heading',
        severity: 'info',
        code: 'LONG_HEADING',
        message: `H${h.level} heading is very long (${h.text.length} chars)`,
        details: { level: h.level, text: h.text.substring(0, 100) + '...' },
      });
    }
  }

  const score = calculateScore(issues);

  return {
    score,
    issues,
    data: {
      headings,
      totalCount: headings.length,
      h1Count: h1s.length,
    },
  };
}

function calculateScore(issues: AnalyzerIssue[]): number {
  let score = 100;
  for (const issue of issues) {
    if (issue.severity === 'critical') score -= 15;
    else if (issue.severity === 'warning') score -= 7;
    else if (issue.severity === 'info') score -= 2;
  }
  return Math.max(0, score);
}
