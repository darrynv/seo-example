import { analyzeMeta } from '@/lib/analyzers/meta-analyzer';
import * as cheerio from 'cheerio';
import type { AnalyzerContext } from '@/lib/analyzers/types';

function createContext(html: string, url = 'https://example.com'): AnalyzerContext {
  return {
    $: cheerio.load(html),
    url,
    fetchResult: {
      html,
      url,
      statusCode: 200,
      contentType: 'text/html',
      responseTimeMs: 500,
      headers: {},
    },
  };
}

describe('analyzeMeta', () => {
  describe('well-optimized page', () => {
    const html = `
      <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Best SEO Practices for Modern Websites in 2025</title>
        <meta name="description" content="Learn the best SEO practices for modern websites. This comprehensive guide covers everything from meta tags to structured data optimization techniques.">
        <link rel="canonical" href="https://example.com/seo-guide">
        <meta property="og:title" content="Best SEO Practices">
        <meta property="og:description" content="Learn the best SEO practices for modern websites.">
        <meta property="og:image" content="https://example.com/og-image.jpg">
      </head>
      <body></body>
      </html>
    `;

    it('should return a perfect score of 100', () => {
      const result = analyzeMeta(createContext(html));
      expect(result.score).toBe(100);
      expect(result.issues).toHaveLength(0);
    });

    it('should populate data fields correctly', () => {
      const result = analyzeMeta(createContext(html));
      expect(result.data.title).toBe('Best SEO Practices for Modern Websites in 2025');
      expect(result.data.canonical).toBe('https://example.com/seo-guide');
      expect(result.data.lang).toBe('en');
      expect(result.data.charset).toBe(true);
      expect(result.data.ogTitle).toBe('Best SEO Practices');
      expect(result.data.ogImage).toBe('https://example.com/og-image.jpg');
    });
  });

  describe('missing critical tags', () => {
    it('should flag missing title as critical', () => {
      const html = '<html><head></head><body></body></html>';
      const result = analyzeMeta(createContext(html));
      const titleIssue = result.issues.find(i => i.code === 'MISSING_TITLE');
      expect(titleIssue).toBeDefined();
      expect(titleIssue!.severity).toBe('critical');
    });

    it('should flag missing meta description as critical', () => {
      const html = '<html><head><title>Some Title Here for Testing</title></head><body></body></html>';
      const result = analyzeMeta(createContext(html));
      const descIssue = result.issues.find(i => i.code === 'MISSING_DESCRIPTION');
      expect(descIssue).toBeDefined();
      expect(descIssue!.severity).toBe('critical');
    });

    it('should flag missing viewport as critical', () => {
      const html = '<html><head><title>Test Page Title Here</title></head><body></body></html>';
      const result = analyzeMeta(createContext(html));
      const vpIssue = result.issues.find(i => i.code === 'MISSING_VIEWPORT');
      expect(vpIssue).toBeDefined();
      expect(vpIssue!.severity).toBe('critical');
    });

    it('should produce a low score when all critical tags are missing', () => {
      const html = '<html><head></head><body></body></html>';
      const result = analyzeMeta(createContext(html));
      // Missing: title(-15), description(-15), viewport(-15), canonical(-7), charset(-7), lang(-7), og:title(-2), og:desc(-2), og:image(-2)
      expect(result.score).toBeLessThanOrEqual(30);
    });
  });

  describe('title length validation', () => {
    it('should flag a short title', () => {
      const html = '<html><head><title>Hi</title></head><body></body></html>';
      const result = analyzeMeta(createContext(html));
      const issue = result.issues.find(i => i.code === 'SHORT_TITLE');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('warning');
    });

    it('should flag a long title', () => {
      const longTitle = 'A'.repeat(65);
      const html = `<html><head><title>${longTitle}</title></head><body></body></html>`;
      const result = analyzeMeta(createContext(html));
      const issue = result.issues.find(i => i.code === 'LONG_TITLE');
      expect(issue).toBeDefined();
      expect(issue!.details).toEqual(expect.objectContaining({ length: 65 }));
    });
  });

  describe('description length validation', () => {
    it('should flag a short description', () => {
      const html = '<html><head><meta name="description" content="Too short"></head><body></body></html>';
      const result = analyzeMeta(createContext(html));
      const issue = result.issues.find(i => i.code === 'SHORT_DESCRIPTION');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('warning');
    });

    it('should flag a long description', () => {
      const longDesc = 'A'.repeat(165);
      const html = `<html><head><meta name="description" content="${longDesc}"></head><body></body></html>`;
      const result = analyzeMeta(createContext(html));
      const issue = result.issues.find(i => i.code === 'LONG_DESCRIPTION');
      expect(issue).toBeDefined();
    });
  });

  describe('Open Graph tags', () => {
    it('should flag missing OG tags as info severity', () => {
      const html = `
        <html lang="en"><head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>A Proper Length Title for Testing Purposes</title>
          <meta name="description" content="A proper length description that is long enough to pass validation checks for the meta analyzer test.">
          <link rel="canonical" href="https://example.com">
        </head><body></body></html>
      `;
      const result = analyzeMeta(createContext(html));
      const ogIssues = result.issues.filter(i => i.code.startsWith('MISSING_OG_'));
      expect(ogIssues).toHaveLength(3);
      ogIssues.forEach(issue => {
        expect(issue.severity).toBe('info');
      });
      // Info issues deduct 2 each, so 3 * 2 = 6 off
      expect(result.score).toBe(94);
    });

    it('should not flag OG tags when all are present', () => {
      const html = `
        <html lang="en"><head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>A Proper Length Title for Testing Purposes</title>
          <meta name="description" content="A proper length description that is long enough to pass validation checks for the meta analyzer test.">
          <link rel="canonical" href="https://example.com">
          <meta property="og:title" content="Title">
          <meta property="og:description" content="Description">
          <meta property="og:image" content="https://example.com/image.jpg">
        </head><body></body></html>
      `;
      const result = analyzeMeta(createContext(html));
      const ogIssues = result.issues.filter(i => i.code.startsWith('MISSING_OG_'));
      expect(ogIssues).toHaveLength(0);
    });
  });

  describe('charset detection', () => {
    it('should detect meta charset attribute', () => {
      const html = '<html><head><meta charset="utf-8"></head><body></body></html>';
      const result = analyzeMeta(createContext(html));
      expect(result.data.charset).toBe(true);
      expect(result.issues.find(i => i.code === 'MISSING_CHARSET')).toBeUndefined();
    });

    it('should detect http-equiv Content-Type as charset', () => {
      const html = '<html><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8"></head><body></body></html>';
      const result = analyzeMeta(createContext(html));
      expect(result.data.charset).toBe(true);
      expect(result.issues.find(i => i.code === 'MISSING_CHARSET')).toBeUndefined();
    });
  });
});
