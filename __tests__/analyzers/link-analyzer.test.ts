import { analyzeLinks } from '@/lib/analyzers/link-analyzer';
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

describe('analyzeLinks', () => {
  describe('well-optimized links', () => {
    const html = `
      <html><body>
        <a href="https://example.com/about">About Us</a>
        <a href="https://example.com/services">Our Services</a>
        <a href="https://external.com/resource" target="_blank" rel="noopener">External Resource</a>
      </body></html>
    `;

    it('should return a perfect score', () => {
      const result = analyzeLinks(createContext(html));
      expect(result.score).toBe(100);
      expect(result.issues).toHaveLength(0);
    });

    it('should correctly count internal and external links', () => {
      const result = analyzeLinks(createContext(html));
      expect(result.data.totalCount).toBe(3);
      expect(result.data.internalCount).toBe(2);
      expect(result.data.externalCount).toBe(1);
    });
  });

  describe('empty link text', () => {
    it('should flag links with no anchor text as warning', () => {
      const html = `
        <html><body>
          <a href="https://example.com/page"></a>
          <a href="https://example.com/other">Valid Text</a>
        </body></html>
      `;
      const result = analyzeLinks(createContext(html));
      const issue = result.issues.find(i => i.code === 'EMPTY_LINK_TEXT');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('warning');
      expect(issue!.details?.count).toBe(1);
    });

    it('should not flag hash-only links as empty text', () => {
      const html = `
        <html><body>
          <a href="#section"></a>
          <a href="https://example.com/about">About</a>
        </body></html>
      `;
      const result = analyzeLinks(createContext(html));
      expect(result.issues.find(i => i.code === 'EMPTY_LINK_TEXT')).toBeUndefined();
    });
  });

  describe('generic anchor text', () => {
    it('should flag generic anchor texts like "click here" and "read more"', () => {
      const html = `
        <html><body>
          <a href="https://example.com/page1">click here</a>
          <a href="https://example.com/page2">Read More</a>
          <a href="https://example.com/page3">Learn More</a>
          <a href="https://example.com/page4">Descriptive Link Text</a>
        </body></html>
      `;
      const result = analyzeLinks(createContext(html));
      const issue = result.issues.find(i => i.code === 'GENERIC_LINK_TEXT');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('info');
      expect(issue!.details?.count).toBe(3);
    });

    it('should not flag descriptive anchor texts', () => {
      const html = `
        <html><body>
          <a href="https://example.com/guide">SEO Best Practices Guide</a>
          <a href="https://example.com/pricing">View Pricing Plans</a>
        </body></html>
      `;
      const result = analyzeLinks(createContext(html));
      expect(result.issues.find(i => i.code === 'GENERIC_LINK_TEXT')).toBeUndefined();
    });
  });

  describe('missing noopener on external links', () => {
    it('should flag external target="_blank" links without rel="noopener"', () => {
      const html = `
        <html><body>
          <a href="https://other-site.com/page" target="_blank">External Link</a>
          <a href="https://another-site.com/page" target="_blank">Another External</a>
          <a href="https://example.com/internal">Internal Link</a>
        </body></html>
      `;
      const result = analyzeLinks(createContext(html));
      const issue = result.issues.find(i => i.code === 'MISSING_NOOPENER');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('warning');
      expect(issue!.details?.count).toBe(2);
    });

    it('should not flag external links that have rel="noopener"', () => {
      const html = `
        <html><body>
          <a href="https://other-site.com/page" target="_blank" rel="noopener noreferrer">Safe External</a>
          <a href="https://example.com/internal">Internal</a>
        </body></html>
      `;
      const result = analyzeLinks(createContext(html));
      expect(result.issues.find(i => i.code === 'MISSING_NOOPENER')).toBeUndefined();
    });

    it('should not flag external links without target="_blank"', () => {
      const html = `
        <html><body>
          <a href="https://other-site.com/page">External without target</a>
          <a href="https://example.com/internal">Internal</a>
        </body></html>
      `;
      const result = analyzeLinks(createContext(html));
      expect(result.issues.find(i => i.code === 'MISSING_NOOPENER')).toBeUndefined();
    });
  });

  describe('empty hrefs', () => {
    it('should flag more than 2 empty or hash-only hrefs as info', () => {
      const html = `
        <html><body>
          <a href="#">Link 1</a>
          <a href="#">Link 2</a>
          <a href="#">Link 3</a>
          <a href="">Link 4</a>
          <a href="https://example.com/real">Real Link</a>
        </body></html>
      `;
      const result = analyzeLinks(createContext(html));
      const issue = result.issues.find(i => i.code === 'EMPTY_HREF');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('info');
      expect(issue!.details?.count).toBe(4);
    });

    it('should not flag 2 or fewer empty hrefs', () => {
      const html = `
        <html><body>
          <a href="#">Skip nav</a>
          <a href="https://example.com/page">Real Link</a>
        </body></html>
      `;
      const result = analyzeLinks(createContext(html));
      expect(result.issues.find(i => i.code === 'EMPTY_HREF')).toBeUndefined();
    });
  });

  describe('no internal links', () => {
    it('should flag pages with only external links as warning', () => {
      const html = `
        <html><body>
          <a href="https://other-site.com/page1" rel="noopener">External 1</a>
          <a href="https://another-site.com/page2" rel="noopener">External 2</a>
        </body></html>
      `;
      const result = analyzeLinks(createContext(html));
      const issue = result.issues.find(i => i.code === 'NO_INTERNAL_LINKS');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('warning');
    });

    it('should not flag when there are no links at all', () => {
      const html = '<html><body><p>No links here.</p></body></html>';
      const result = analyzeLinks(createContext(html));
      expect(result.issues.find(i => i.code === 'NO_INTERNAL_LINKS')).toBeUndefined();
      expect(result.data.totalCount).toBe(0);
    });
  });
});
