import { analyzeTechnical } from '@/lib/analyzers/technical-analyzer';
import * as cheerio from 'cheerio';
import type { AnalyzerContext } from '@/lib/analyzers/types';

function createContext(
  html: string,
  url = 'https://example.com',
  overrides: Partial<AnalyzerContext['fetchResult']> = {}
): AnalyzerContext {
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
      ...overrides,
    },
  };
}

describe('analyzeTechnical', () => {
  describe('well-optimized page', () => {
    const html = `<!DOCTYPE html>
      <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <link rel="icon" href="/favicon.ico">
        <script type="application/ld+json">{"@type":"WebPage"}</script>
        <script src="/app.js" defer></script>
      </head>
      <body><p>Hello</p></body>
      </html>
    `;

    it('should return a perfect score', () => {
      const result = analyzeTechnical(createContext(html));
      expect(result.score).toBe(100);
      expect(result.issues).toHaveLength(0);
    });

    it('should populate data fields correctly', () => {
      const result = analyzeTechnical(createContext(html));
      expect(result.data.isHttps).toBe(true);
      expect(result.data.hasDoctype).toBe(true);
      expect(result.data.hasViewport).toBe(true);
      expect(result.data.hasStructuredData).toBe(true);
      expect(result.data.hasFavicon).toBe(true);
    });
  });

  describe('HTTPS check', () => {
    it('should flag non-HTTPS URLs as critical', () => {
      const html = '<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width"></head><body></body></html>';
      const result = analyzeTechnical(createContext(html, 'http://example.com'));
      const issue = result.issues.find(i => i.code === 'NO_HTTPS');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('critical');
    });

    it('should not flag HTTPS URLs', () => {
      const html = '<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width"></head><body></body></html>';
      const result = analyzeTechnical(createContext(html, 'https://example.com'));
      expect(result.issues.find(i => i.code === 'NO_HTTPS')).toBeUndefined();
      expect(result.data.isHttps).toBe(true);
    });
  });

  describe('DOCTYPE', () => {
    it('should flag missing DOCTYPE as warning', () => {
      const html = '<html><head><meta name="viewport" content="width=device-width"></head><body></body></html>';
      const result = analyzeTechnical(createContext(html));
      const issue = result.issues.find(i => i.code === 'MISSING_DOCTYPE');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('warning');
    });

    it('should detect DOCTYPE regardless of case', () => {
      const html = '<!doctype html><html><head><meta name="viewport" content="width=device-width"></head><body></body></html>';
      const result = analyzeTechnical(createContext(html));
      expect(result.issues.find(i => i.code === 'MISSING_DOCTYPE')).toBeUndefined();
      expect(result.data.hasDoctype).toBe(true);
    });
  });

  describe('viewport meta tag', () => {
    it('should flag missing viewport as critical', () => {
      const html = '<!DOCTYPE html><html><head></head><body></body></html>';
      const result = analyzeTechnical(createContext(html));
      const issue = result.issues.find(i => i.code === 'MISSING_VIEWPORT');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('critical');
    });
  });

  describe('robots noindex', () => {
    it('should flag noindex directive as warning', () => {
      const html = '<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex, nofollow"></head><body></body></html>';
      const result = analyzeTechnical(createContext(html));
      const issue = result.issues.find(i => i.code === 'NOINDEX');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('warning');
    });

    it('should not flag when robots meta allows indexing', () => {
      const html = '<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width"><meta name="robots" content="index, follow"></head><body></body></html>';
      const result = analyzeTechnical(createContext(html));
      expect(result.issues.find(i => i.code === 'NOINDEX')).toBeUndefined();
    });
  });

  describe('response time', () => {
    it('should flag response times over 3000ms as critical', () => {
      const html = '<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width"></head><body></body></html>';
      const result = analyzeTechnical(createContext(html, 'https://example.com', { responseTimeMs: 4500 }));
      const issue = result.issues.find(i => i.code === 'SLOW_RESPONSE');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('critical');
    });

    it('should flag response times between 1000ms and 3000ms as warning', () => {
      const html = '<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width"></head><body></body></html>';
      const result = analyzeTechnical(createContext(html, 'https://example.com', { responseTimeMs: 1500 }));
      const issue = result.issues.find(i => i.code === 'MODERATE_RESPONSE');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('warning');
    });

    it('should not flag fast response times', () => {
      const html = '<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width"></head><body></body></html>';
      const result = analyzeTechnical(createContext(html, 'https://example.com', { responseTimeMs: 300 }));
      expect(result.issues.find(i => i.code === 'SLOW_RESPONSE')).toBeUndefined();
      expect(result.issues.find(i => i.code === 'MODERATE_RESPONSE')).toBeUndefined();
    });
  });

  describe('structured data and favicon', () => {
    it('should flag missing structured data as info', () => {
      const html = '<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width"><link rel="icon" href="/favicon.ico"></head><body></body></html>';
      const result = analyzeTechnical(createContext(html));
      const issue = result.issues.find(i => i.code === 'NO_STRUCTURED_DATA');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('info');
    });

    it('should flag missing favicon as info', () => {
      const html = '<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width"><script type="application/ld+json">{}</script></head><body></body></html>';
      const result = analyzeTechnical(createContext(html));
      const issue = result.issues.find(i => i.code === 'MISSING_FAVICON');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('info');
    });

    it('should detect shortcut icon as valid favicon', () => {
      const html = '<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width"><link rel="shortcut icon" href="/favicon.ico"><script type="application/ld+json">{}</script></head><body></body></html>';
      const result = analyzeTechnical(createContext(html));
      expect(result.issues.find(i => i.code === 'MISSING_FAVICON')).toBeUndefined();
      expect(result.data.hasFavicon).toBe(true);
    });
  });

  describe('async/defer scripts', () => {
    it('should flag all scripts lacking async/defer as info', () => {
      const html = `<!DOCTYPE html>
        <html><head>
          <meta name="viewport" content="width=device-width">
          <link rel="icon" href="/favicon.ico">
          <script type="application/ld+json">{}</script>
          <script src="/app.js"></script>
          <script src="/vendor.js"></script>
        </head><body></body></html>
      `;
      const result = analyzeTechnical(createContext(html));
      const issue = result.issues.find(i => i.code === 'NO_ASYNC_SCRIPTS');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('info');
      expect(issue!.message).toContain('2');
    });

    it('should not flag when at least one script has async or defer', () => {
      const html = `<!DOCTYPE html>
        <html><head>
          <meta name="viewport" content="width=device-width">
          <link rel="icon" href="/favicon.ico">
          <script type="application/ld+json">{}</script>
          <script src="/app.js" async></script>
          <script src="/vendor.js"></script>
        </head><body></body></html>
      `;
      const result = analyzeTechnical(createContext(html));
      expect(result.issues.find(i => i.code === 'NO_ASYNC_SCRIPTS')).toBeUndefined();
    });

    it('should not flag inline scripts without src', () => {
      const html = `<!DOCTYPE html>
        <html><head>
          <meta name="viewport" content="width=device-width">
          <link rel="icon" href="/favicon.ico">
          <script type="application/ld+json">{}</script>
          <script>var x = 1;</script>
        </head><body></body></html>
      `;
      const result = analyzeTechnical(createContext(html));
      expect(result.issues.find(i => i.code === 'NO_ASYNC_SCRIPTS')).toBeUndefined();
    });
  });
});
