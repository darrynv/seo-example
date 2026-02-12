import { analyzeHeadings } from '@/lib/analyzers/heading-analyzer';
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

describe('analyzeHeadings', () => {
  describe('well-structured headings', () => {
    const html = `
      <html><body>
        <h1>Main Page Title</h1>
        <h2>Section One</h2>
        <h3>Subsection</h3>
        <h2>Section Two</h2>
        <h3>Another Subsection</h3>
      </body></html>
    `;

    it('should return a perfect score', () => {
      const result = analyzeHeadings(createContext(html));
      expect(result.score).toBe(100);
      expect(result.issues).toHaveLength(0);
    });

    it('should correctly count headings', () => {
      const result = analyzeHeadings(createContext(html));
      expect(result.data.totalCount).toBe(5);
      expect(result.data.h1Count).toBe(1);
    });
  });

  describe('missing H1', () => {
    it('should flag missing H1 as critical', () => {
      const html = '<html><body><h2>Not an H1</h2></body></html>';
      const result = analyzeHeadings(createContext(html));
      const issue = result.issues.find(i => i.code === 'MISSING_H1');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('critical');
    });

    it('should flag first heading not being H1', () => {
      const html = '<html><body><h2>Starts with H2</h2><h1>Late H1</h1></body></html>';
      const result = analyzeHeadings(createContext(html));
      const issue = result.issues.find(i => i.code === 'FIRST_HEADING_NOT_H1');
      expect(issue).toBeDefined();
      expect(issue!.message).toContain('H2');
    });
  });

  describe('multiple H1 tags', () => {
    it('should flag multiple H1s as warning', () => {
      const html = `
        <html><body>
          <h1>First Title</h1>
          <h1>Second Title</h1>
          <h1>Third Title</h1>
        </body></html>
      `;
      const result = analyzeHeadings(createContext(html));
      const issue = result.issues.find(i => i.code === 'MULTIPLE_H1');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('warning');
      expect(issue!.details?.h1s).toHaveLength(3);
    });
  });

  describe('empty headings', () => {
    it('should flag empty headings as warning', () => {
      const html = `
        <html><body>
          <h1>Title</h1>
          <h2></h2>
          <h3>   </h3>
        </body></html>
      `;
      const result = analyzeHeadings(createContext(html));
      const issue = result.issues.find(i => i.code === 'EMPTY_HEADING');
      expect(issue).toBeDefined();
      expect(issue!.details?.count).toBe(2);
    });
  });

  describe('heading level skipping', () => {
    it('should flag skipped heading levels', () => {
      const html = `
        <html><body>
          <h1>Title</h1>
          <h3>Skipped H2</h3>
          <h6>Skipped many levels</h6>
        </body></html>
      `;
      const result = analyzeHeadings(createContext(html));
      const skipIssues = result.issues.filter(i => i.code === 'SKIPPED_HEADING_LEVEL');
      expect(skipIssues).toHaveLength(2);
      expect(skipIssues[0].details?.from).toBe(1);
      expect(skipIssues[0].details?.to).toBe(3);
      expect(skipIssues[1].details?.from).toBe(3);
      expect(skipIssues[1].details?.to).toBe(6);
    });

    it('should not flag going from H3 back up to H2', () => {
      const html = `
        <html><body>
          <h1>Title</h1>
          <h2>Section</h2>
          <h3>Sub</h3>
          <h2>Another Section</h2>
        </body></html>
      `;
      const result = analyzeHeadings(createContext(html));
      const skipIssues = result.issues.filter(i => i.code === 'SKIPPED_HEADING_LEVEL');
      expect(skipIssues).toHaveLength(0);
    });
  });

  describe('long headings', () => {
    it('should flag headings over 100 characters as info', () => {
      const longText = 'A'.repeat(105);
      const html = `<html><body><h1>${longText}</h1></body></html>`;
      const result = analyzeHeadings(createContext(html));
      const issue = result.issues.find(i => i.code === 'LONG_HEADING');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('info');
      expect(issue!.details?.text).toHaveLength(103); // 100 chars + '...'
    });

    it('should not flag headings under 100 characters', () => {
      const html = '<html><body><h1>This is a reasonable heading length</h1></body></html>';
      const result = analyzeHeadings(createContext(html));
      const issue = result.issues.find(i => i.code === 'LONG_HEADING');
      expect(issue).toBeUndefined();
    });
  });

  describe('no headings at all', () => {
    it('should flag missing H1 but have no other heading issues', () => {
      const html = '<html><body><p>No headings here.</p></body></html>';
      const result = analyzeHeadings(createContext(html));
      expect(result.data.totalCount).toBe(0);
      expect(result.data.h1Count).toBe(0);
      const issue = result.issues.find(i => i.code === 'MISSING_H1');
      expect(issue).toBeDefined();
      // Should not flag FIRST_HEADING_NOT_H1 when there are zero headings
      expect(result.issues.find(i => i.code === 'FIRST_HEADING_NOT_H1')).toBeUndefined();
    });
  });
});
