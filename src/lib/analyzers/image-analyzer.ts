import type { AnalyzerContext } from './types';
import type { AnalyzerResult, AnalyzerIssue } from '@/types';

interface ImageInfo {
  src: string;
  alt: string | undefined;
  hasWidth: boolean;
  hasHeight: boolean;
  hasLazyLoading: boolean;
}

export function analyzeImages(ctx: AnalyzerContext): AnalyzerResult {
  const { $ } = ctx;
  const issues: AnalyzerIssue[] = [];

  const images: ImageInfo[] = [];
  $('img').each((_, el) => {
    const $el = $(el);
    images.push({
      src: $el.attr('src') || '',
      alt: $el.attr('alt'),
      hasWidth: !!$el.attr('width'),
      hasHeight: !!$el.attr('height'),
      hasLazyLoading: $el.attr('loading') === 'lazy',
    });
  });

  if (images.length === 0) {
    return {
      score: 100,
      issues: [],
      data: { images: [], totalCount: 0, missingAltCount: 0, missingDimensionsCount: 0, lazyLoadedCount: 0 },
    };
  }

  // Check for missing alt text
  const missingAlt = images.filter(img => img.alt === undefined);
  const emptyAlt = images.filter(img => img.alt !== undefined && img.alt.trim() === '');

  if (missingAlt.length > 0) {
    issues.push({
      category: 'image',
      severity: 'critical',
      code: 'MISSING_ALT',
      message: `${missingAlt.length} image(s) missing alt attribute`,
      details: { count: missingAlt.length, srcs: missingAlt.slice(0, 5).map(i => i.src) },
    });
  }

  if (emptyAlt.length > images.length * 0.5 && emptyAlt.length > 2) {
    issues.push({
      category: 'image',
      severity: 'info',
      code: 'MANY_EMPTY_ALT',
      message: `${emptyAlt.length} image(s) have empty alt text. Ensure decorative images use empty alt and informative images have descriptive alt.`,
      details: { count: emptyAlt.length },
    });
  }

  // Check for missing dimensions
  const missingDimensions = images.filter(img => !img.hasWidth || !img.hasHeight);
  if (missingDimensions.length > 0) {
    issues.push({
      category: 'image',
      severity: 'warning',
      code: 'MISSING_DIMENSIONS',
      message: `${missingDimensions.length} image(s) missing width/height attributes. This can cause layout shifts.`,
      details: { count: missingDimensions.length },
    });
  }

  // Check for lazy loading
  const belowFoldImages = images.slice(1); // Skip first image (likely above fold)
  const nonLazyImages = belowFoldImages.filter(img => !img.hasLazyLoading);
  if (nonLazyImages.length > 2) {
    issues.push({
      category: 'image',
      severity: 'info',
      code: 'NO_LAZY_LOADING',
      message: `${nonLazyImages.length} image(s) could benefit from lazy loading`,
      details: { count: nonLazyImages.length },
    });
  }

  // Check for images without src
  const noSrc = images.filter(img => !img.src);
  if (noSrc.length > 0) {
    issues.push({
      category: 'image',
      severity: 'warning',
      code: 'MISSING_SRC',
      message: `${noSrc.length} image(s) missing src attribute`,
      details: { count: noSrc.length },
    });
  }

  const score = calculateScore(issues);
  const lazyLoadedCount = images.filter(img => img.hasLazyLoading).length;

  return {
    score,
    issues,
    data: {
      images: images.slice(0, 20), // Limit stored data
      totalCount: images.length,
      missingAltCount: missingAlt.length,
      missingDimensionsCount: missingDimensions.length,
      lazyLoadedCount,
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
