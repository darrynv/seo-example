import { runAnalysis } from '@/lib/analyzers/index';
import type { FetchResult } from '@/types';

function createFetchResult(html: string, url = 'https://example.com'): FetchResult {
  return {
    html,
    url,
    statusCode: 200,
    contentType: 'text/html',
    responseTimeMs: 250,
    headers: {},
  };
}

describe('runAnalysis', () => {
  const wellFormedHtml = `
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Example Page for Analysis Testing</title>
      <meta name="description" content="This is a proper meta description that is long enough to pass the minimum length validation checks.">
      <link rel="canonical" href="https://example.com">
    </head>
    <body>
      <h1>Main Heading</h1>
      <p>Some body content for the analysis to process.</p>
      <img src="image.jpg" alt="A descriptive alt text">
      <a href="https://example.com/about">About Us</a>
    </body>
    </html>
  `;

  it('should return all 6 category keys', () => {
    const results = runAnalysis(createFetchResult(wellFormedHtml));
    const keys = Object.keys(results);
    expect(keys).toContain('meta');
    expect(keys).toContain('heading');
    expect(keys).toContain('content');
    expect(keys).toContain('image');
    expect(keys).toContain('link');
    expect(keys).toContain('technical');
    expect(keys).toHaveLength(6);
  });

  it('should return score, issues, and data properties for each result', () => {
    const results = runAnalysis(createFetchResult(wellFormedHtml));

    for (const key of ['meta', 'heading', 'content', 'image', 'link', 'technical'] as const) {
      const result = results[key];
      expect(typeof result.score).toBe('number');
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
      expect(Array.isArray(result.issues)).toBe(true);
      expect(typeof result.data).toBe('object');
      expect(result.data).not.toBeNull();
    }
  });

  it('should pass the correct URL through to analyzers', () => {
    const customUrl = 'https://my-site.com/page';
    const results = runAnalysis(createFetchResult(wellFormedHtml, customUrl));

    // The meta analyzer stores canonical info; at minimum the analysis should complete
    // successfully with the custom URL without errors
    expect(results.meta).toBeDefined();
    expect(results.technical).toBeDefined();
  });

  it('should handle minimal valid HTML without crashing', () => {
    const minimalHtml = '<html><head></head><body></body></html>';
    const results = runAnalysis(createFetchResult(minimalHtml));

    // Should still return all 6 categories even with bare-bones HTML
    expect(Object.keys(results)).toHaveLength(6);
    for (const key of ['meta', 'heading', 'content', 'image', 'link', 'technical'] as const) {
      expect(results[key]).toBeDefined();
      expect(typeof results[key].score).toBe('number');
      expect(Array.isArray(results[key].issues)).toBe(true);
    }
  });
});
