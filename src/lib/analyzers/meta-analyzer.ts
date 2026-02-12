import type { AnalyzerContext } from './types';
import type { AnalyzerResult, AnalyzerIssue } from '@/types';

export function analyzeMeta(ctx: AnalyzerContext): AnalyzerResult {
  const { $ } = ctx;
  const issues: AnalyzerIssue[] = [];

  // Title
  const title = $('title').first().text().trim();
  if (!title) {
    issues.push({ category: 'meta', severity: 'critical', code: 'MISSING_TITLE', message: 'Page is missing a <title> tag' });
  } else if (title.length < 10) {
    issues.push({ category: 'meta', severity: 'warning', code: 'SHORT_TITLE', message: `Title is too short (${title.length} chars). Aim for 50-60 characters.`, details: { title, length: title.length } });
  } else if (title.length > 60) {
    issues.push({ category: 'meta', severity: 'warning', code: 'LONG_TITLE', message: `Title is too long (${title.length} chars). Keep under 60 characters.`, details: { title, length: title.length } });
  }

  // Meta description
  const description = $('meta[name="description"]').attr('content')?.trim();
  if (!description) {
    issues.push({ category: 'meta', severity: 'critical', code: 'MISSING_DESCRIPTION', message: 'Page is missing a meta description' });
  } else if (description.length < 50) {
    issues.push({ category: 'meta', severity: 'warning', code: 'SHORT_DESCRIPTION', message: `Meta description is too short (${description.length} chars). Aim for 120-160 characters.`, details: { description, length: description.length } });
  } else if (description.length > 160) {
    issues.push({ category: 'meta', severity: 'warning', code: 'LONG_DESCRIPTION', message: `Meta description is too long (${description.length} chars). Keep under 160 characters.`, details: { description, length: description.length } });
  }

  // Canonical
  const canonical = $('link[rel="canonical"]').attr('href');
  if (!canonical) {
    issues.push({ category: 'meta', severity: 'warning', code: 'MISSING_CANONICAL', message: 'Page is missing a canonical URL' });
  }

  // Viewport
  const viewport = $('meta[name="viewport"]').attr('content');
  if (!viewport) {
    issues.push({ category: 'meta', severity: 'critical', code: 'MISSING_VIEWPORT', message: 'Page is missing a viewport meta tag' });
  }

  // Charset
  const charset = $('meta[charset]').length > 0 || $('meta[http-equiv="Content-Type"]').length > 0;
  if (!charset) {
    issues.push({ category: 'meta', severity: 'warning', code: 'MISSING_CHARSET', message: 'Page is missing a charset declaration' });
  }

  // Lang attribute
  const lang = $('html').attr('lang');
  if (!lang) {
    issues.push({ category: 'meta', severity: 'warning', code: 'MISSING_LANG', message: 'HTML tag is missing a lang attribute' });
  }

  // Open Graph
  const ogTitle = $('meta[property="og:title"]').attr('content');
  const ogDescription = $('meta[property="og:description"]').attr('content');
  const ogImage = $('meta[property="og:image"]').attr('content');

  if (!ogTitle) {
    issues.push({ category: 'meta', severity: 'info', code: 'MISSING_OG_TITLE', message: 'Missing Open Graph title tag' });
  }
  if (!ogDescription) {
    issues.push({ category: 'meta', severity: 'info', code: 'MISSING_OG_DESCRIPTION', message: 'Missing Open Graph description tag' });
  }
  if (!ogImage) {
    issues.push({ category: 'meta', severity: 'info', code: 'MISSING_OG_IMAGE', message: 'Missing Open Graph image tag' });
  }

  const score = calculateScore(issues);

  return {
    score,
    issues,
    data: {
      title: title || null,
      description: description || null,
      canonical: canonical || null,
      viewport: viewport || null,
      charset,
      lang: lang || null,
      ogTitle: ogTitle || null,
      ogDescription: ogDescription || null,
      ogImage: ogImage || null,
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
