import { analyzeImages } from '@/lib/analyzers/image-analyzer';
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

describe('analyzeImages', () => {
  describe('no images on page', () => {
    it('should return score 100 with no issues', () => {
      const html = '<html><body><p>No images here.</p></body></html>';
      const result = analyzeImages(createContext(html));
      expect(result.score).toBe(100);
      expect(result.issues).toHaveLength(0);
      expect(result.data.totalCount).toBe(0);
    });
  });

  describe('well-optimized images', () => {
    it('should return a perfect score for images with alt, dimensions, and lazy loading', () => {
      const html = `
        <html><body>
          <img src="/hero.jpg" alt="Hero banner" width="1200" height="600">
          <img src="/photo.jpg" alt="Team photo" width="800" height="400" loading="lazy">
          <img src="/icon.png" alt="Contact icon" width="24" height="24" loading="lazy">
        </body></html>
      `;
      const result = analyzeImages(createContext(html));
      expect(result.score).toBe(100);
      expect(result.issues).toHaveLength(0);
      expect(result.data.totalCount).toBe(3);
      expect(result.data.missingAltCount).toBe(0);
      expect(result.data.lazyLoadedCount).toBe(2);
    });
  });

  describe('missing alt attributes', () => {
    it('should flag images without any alt attribute as critical', () => {
      const html = `
        <html><body>
          <img src="/photo1.jpg">
          <img src="/photo2.jpg">
        </body></html>
      `;
      const result = analyzeImages(createContext(html));
      const issue = result.issues.find(i => i.code === 'MISSING_ALT');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('critical');
      expect(issue!.details?.count).toBe(2);
    });

    it('should distinguish between missing alt and empty alt', () => {
      const html = `
        <html><body>
          <img src="/decorative.jpg" alt="">
          <img src="/content.jpg">
        </body></html>
      `;
      const result = analyzeImages(createContext(html));
      const missingAlt = result.issues.find(i => i.code === 'MISSING_ALT');
      expect(missingAlt).toBeDefined();
      expect(missingAlt!.details?.count).toBe(1);
    });
  });

  describe('missing dimensions', () => {
    it('should flag images missing width or height as warning', () => {
      const html = `
        <html><body>
          <img src="/photo.jpg" alt="Photo" width="400">
          <img src="/icon.png" alt="Icon">
        </body></html>
      `;
      const result = analyzeImages(createContext(html));
      const issue = result.issues.find(i => i.code === 'MISSING_DIMENSIONS');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('warning');
      expect(issue!.details?.count).toBe(2);
    });
  });

  describe('lazy loading', () => {
    it('should flag non-lazy below-fold images when more than 2 lack lazy loading', () => {
      const html = `
        <html><body>
          <img src="/hero.jpg" alt="Hero" width="1200" height="600">
          <img src="/a.jpg" alt="A" width="400" height="300">
          <img src="/b.jpg" alt="B" width="400" height="300">
          <img src="/c.jpg" alt="C" width="400" height="300">
          <img src="/d.jpg" alt="D" width="400" height="300">
        </body></html>
      `;
      const result = analyzeImages(createContext(html));
      const issue = result.issues.find(i => i.code === 'NO_LAZY_LOADING');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('info');
      // First image skipped (above fold), remaining 4 lack lazy loading
      expect(issue!.details?.count).toBe(4);
    });

    it('should not flag lazy loading when below-fold images have loading=lazy', () => {
      const html = `
        <html><body>
          <img src="/hero.jpg" alt="Hero" width="1200" height="600">
          <img src="/a.jpg" alt="A" width="400" height="300" loading="lazy">
          <img src="/b.jpg" alt="B" width="400" height="300" loading="lazy">
        </body></html>
      `;
      const result = analyzeImages(createContext(html));
      expect(result.issues.find(i => i.code === 'NO_LAZY_LOADING')).toBeUndefined();
    });
  });

  describe('missing src', () => {
    it('should flag images without src as warning', () => {
      const html = `
        <html><body>
          <img alt="Broken image">
          <img alt="Another broken">
        </body></html>
      `;
      const result = analyzeImages(createContext(html));
      const issue = result.issues.find(i => i.code === 'MISSING_SRC');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('warning');
      expect(issue!.details?.count).toBe(2);
    });
  });

  describe('many empty alt texts', () => {
    it('should flag when more than half of images and more than 2 have empty alt', () => {
      const html = `
        <html><body>
          <img src="/a.jpg" alt="" width="100" height="100">
          <img src="/b.jpg" alt="" width="100" height="100">
          <img src="/c.jpg" alt="" width="100" height="100">
          <img src="/d.jpg" alt="" width="100" height="100">
        </body></html>
      `;
      const result = analyzeImages(createContext(html));
      const issue = result.issues.find(i => i.code === 'MANY_EMPTY_ALT');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('info');
    });

    it('should not flag when only a few images have empty alt', () => {
      const html = `
        <html><body>
          <img src="/a.jpg" alt="" width="100" height="100">
          <img src="/b.jpg" alt="Real alt" width="100" height="100">
          <img src="/c.jpg" alt="Content" width="100" height="100">
          <img src="/d.jpg" alt="Description" width="100" height="100">
        </body></html>
      `;
      const result = analyzeImages(createContext(html));
      expect(result.issues.find(i => i.code === 'MANY_EMPTY_ALT')).toBeUndefined();
    });
  });
});
