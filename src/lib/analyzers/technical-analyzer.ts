import type { AnalyzerContext } from './types';
import type { AnalyzerResult, AnalyzerIssue } from '@/types';

export function analyzeTechnical(ctx: AnalyzerContext): AnalyzerResult {
  const { $, url, fetchResult } = ctx;
  const issues: AnalyzerIssue[] = [];

  // HTTPS check
  let isHttps = false;
  try {
    isHttps = new URL(url).protocol === 'https:';
  } catch {
    // ignore
  }
  if (!isHttps) {
    issues.push({ category: 'technical', severity: 'critical', code: 'NO_HTTPS', message: 'Page is not served over HTTPS' });
  }

  // Doctype check
  const hasDoctype = fetchResult.html.trimStart().toLowerCase().startsWith('<!doctype');
  if (!hasDoctype) {
    issues.push({ category: 'technical', severity: 'warning', code: 'MISSING_DOCTYPE', message: 'Page is missing a DOCTYPE declaration' });
  }

  // Viewport meta
  const viewport = $('meta[name="viewport"]').attr('content');
  if (!viewport) {
    issues.push({ category: 'technical', severity: 'critical', code: 'MISSING_VIEWPORT', message: 'Page is missing viewport meta tag for mobile responsiveness' });
  }

  // Robots meta
  const robots = $('meta[name="robots"]').attr('content')?.toLowerCase();
  if (robots && robots.includes('noindex')) {
    issues.push({ category: 'technical', severity: 'warning', code: 'NOINDEX', message: 'Page has a noindex directive — it will not appear in search results', details: { robots } });
  }

  // Structured data (JSON-LD)
  const jsonLd = $('script[type="application/ld+json"]');
  if (jsonLd.length === 0) {
    issues.push({ category: 'technical', severity: 'info', code: 'NO_STRUCTURED_DATA', message: 'Page has no structured data (JSON-LD). Adding structured data can improve search appearance.' });
  }

  // Response time
  if (fetchResult.responseTimeMs > 3000) {
    issues.push({ category: 'technical', severity: 'critical', code: 'SLOW_RESPONSE', message: `Page response time is ${fetchResult.responseTimeMs}ms. Aim for under 3 seconds.`, details: { responseTimeMs: fetchResult.responseTimeMs } });
  } else if (fetchResult.responseTimeMs > 1000) {
    issues.push({ category: 'technical', severity: 'warning', code: 'MODERATE_RESPONSE', message: `Page response time is ${fetchResult.responseTimeMs}ms. Aim for under 1 second.`, details: { responseTimeMs: fetchResult.responseTimeMs } });
  }

  // Favicon
  const favicon = $('link[rel="icon"], link[rel="shortcut icon"]');
  if (favicon.length === 0) {
    issues.push({ category: 'technical', severity: 'info', code: 'MISSING_FAVICON', message: 'Page is missing a favicon link' });
  }

  // Check for render-blocking resources hints
  const deferScripts = $('script[defer], script[async]').length;
  const totalScripts = $('script[src]').length;
  if (totalScripts > 0 && deferScripts === 0) {
    issues.push({ category: 'technical', severity: 'info', code: 'NO_ASYNC_SCRIPTS', message: `All ${totalScripts} script(s) lack async/defer attributes, which may block rendering` });
  }

  const score = calculateScore(issues);

  return {
    score,
    issues,
    data: {
      isHttps,
      hasDoctype,
      hasViewport: !!viewport,
      robotsDirective: robots || null,
      hasStructuredData: jsonLd.length > 0,
      responseTimeMs: fetchResult.responseTimeMs,
      hasFavicon: favicon.length > 0,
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
