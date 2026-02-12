import type { AnalyzerContext } from './types';
import type { AnalyzerResult, AnalyzerIssue } from '@/types';

interface LinkInfo {
  href: string;
  text: string;
  isExternal: boolean;
  hasNoopener: boolean;
  hasTarget: boolean;
  targetValue: string | undefined;
}

export function analyzeLinks(ctx: AnalyzerContext): AnalyzerResult {
  const { $, url } = ctx;
  const issues: AnalyzerIssue[] = [];

  let pageHost: string;
  try {
    pageHost = new URL(url).hostname;
  } catch {
    pageHost = '';
  }

  const links: LinkInfo[] = [];
  $('a').each((_, el) => {
    const $el = $(el);
    const href = $el.attr('href') || '';
    const text = $el.text().trim();
    const rel = $el.attr('rel') || '';
    const target = $el.attr('target');

    let isExternal = false;
    try {
      if (href && !href.startsWith('#') && !href.startsWith('javascript:') && !href.startsWith('mailto:')) {
        const linkUrl = new URL(href, url);
        isExternal = linkUrl.hostname !== pageHost;
      }
    } catch {
      // Invalid URL, treat as internal
    }

    links.push({
      href,
      text,
      isExternal,
      hasNoopener: rel.includes('noopener'),
      hasTarget: !!target,
      targetValue: target,
    });
  });

  const internalLinks = links.filter(l => !l.isExternal);
  const externalLinks = links.filter(l => l.isExternal);

  // Check for missing link text
  const emptyLinks = links.filter(l => !l.text && !l.href.startsWith('#'));
  if (emptyLinks.length > 0) {
    issues.push({
      category: 'link',
      severity: 'warning',
      code: 'EMPTY_LINK_TEXT',
      message: `${emptyLinks.length} link(s) have no anchor text`,
      details: { count: emptyLinks.length, hrefs: emptyLinks.slice(0, 5).map(l => l.href) },
    });
  }

  // Check for generic anchor text
  const genericTexts = ['click here', 'read more', 'learn more', 'here', 'link', 'more'];
  const genericLinks = links.filter(l => genericTexts.includes(l.text.toLowerCase()));
  if (genericLinks.length > 0) {
    issues.push({
      category: 'link',
      severity: 'info',
      code: 'GENERIC_LINK_TEXT',
      message: `${genericLinks.length} link(s) use generic anchor text like "click here" or "read more"`,
      details: { count: genericLinks.length, texts: genericLinks.slice(0, 5).map(l => l.text) },
    });
  }

  // Check external links for noopener
  const unsafeExternal = externalLinks.filter(l => l.targetValue === '_blank' && !l.hasNoopener);
  if (unsafeExternal.length > 0) {
    issues.push({
      category: 'link',
      severity: 'warning',
      code: 'MISSING_NOOPENER',
      message: `${unsafeExternal.length} external link(s) with target="_blank" missing rel="noopener"`,
      details: { count: unsafeExternal.length, hrefs: unsafeExternal.slice(0, 5).map(l => l.href) },
    });
  }

  // Check for broken-looking links
  const emptyHrefs = links.filter(l => !l.href || l.href === '#');
  if (emptyHrefs.length > 2) {
    issues.push({
      category: 'link',
      severity: 'info',
      code: 'EMPTY_HREF',
      message: `${emptyHrefs.length} link(s) have empty or "#" href`,
      details: { count: emptyHrefs.length },
    });
  }

  // Check for no internal links
  if (internalLinks.length === 0 && links.length > 0) {
    issues.push({
      category: 'link',
      severity: 'warning',
      code: 'NO_INTERNAL_LINKS',
      message: 'Page has no internal links. Internal linking helps SEO.',
    });
  }

  const score = calculateScore(issues);

  return {
    score,
    issues,
    data: {
      totalCount: links.length,
      internalCount: internalLinks.length,
      externalCount: externalLinks.length,
      emptyTextCount: emptyLinks.length,
      missingNoopenerCount: unsafeExternal.length,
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
