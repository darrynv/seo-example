import { analyzeContent } from '@/lib/analyzers/content-analyzer';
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

function generateWords(count: number, word = 'lorem'): string {
  return Array(count).fill(word).join(' ');
}

describe('analyzeContent', () => {
  describe('well-optimized content', () => {
    it('should return a perfect score for rich content with paragraphs', () => {
      // Build content with many distinct words so no single keyword exceeds 5% density
      const sentences = [];
      const wordBank = [
        'alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot', 'golf', 'hotel',
        'india', 'juliet', 'kilo', 'lima', 'mike', 'november', 'oscar', 'papa',
        'quebec', 'romeo', 'sierra', 'tango', 'uniform', 'victor', 'whiskey',
        'xray', 'yankee', 'zulu', 'abstract', 'balance', 'capture', 'dynamic',
      ];
      for (let i = 0; i < 320; i++) {
        sentences.push(wordBank[i % wordBank.length]);
      }
      const diverseContent = `
        <html><body>
          <p>${sentences.slice(0, 80).join(' ')}</p>
          <p>${sentences.slice(80, 160).join(' ')}</p>
          <p>${sentences.slice(160, 240).join(' ')}</p>
          <p>${sentences.slice(240, 320).join(' ')}</p>
        </body></html>
      `;
      const result = analyzeContent(createContext(diverseContent));
      expect(result.score).toBe(100);
      expect(result.issues).toHaveLength(0);
    });

    it('should report correct word count and paragraph count', () => {
      const html = `
        <html><body>
          <p>${generateWords(150, 'alpha')}</p>
          <p>${generateWords(160, 'beta')}</p>
        </body></html>
      `;
      const result = analyzeContent(createContext(html));
      expect(result.data.wordCount).toBeGreaterThanOrEqual(300);
      expect(result.data.paragraphCount).toBe(2);
    });
  });

  describe('thin content', () => {
    it('should flag pages with fewer than 100 words as critical', () => {
      const html = `<html><body><p>${generateWords(50, 'short')}</p></body></html>`;
      const result = analyzeContent(createContext(html));
      const issue = result.issues.find(i => i.code === 'THIN_CONTENT');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('critical');
    });

    it('should flag pages with 100-299 words as warning', () => {
      const html = `<html><body><p>${generateWords(150, 'moderate')}</p></body></html>`;
      const result = analyzeContent(createContext(html));
      const issue = result.issues.find(i => i.code === 'LOW_WORD_COUNT');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('warning');
    });

    it('should not flag pages with 300+ words', () => {
      const html = `<html><body><p>${generateWords(350, 'enough')}</p></body></html>`;
      const result = analyzeContent(createContext(html));
      expect(result.issues.find(i => i.code === 'THIN_CONTENT')).toBeUndefined();
      expect(result.issues.find(i => i.code === 'LOW_WORD_COUNT')).toBeUndefined();
    });
  });

  describe('paragraph structure', () => {
    it('should flag no paragraphs when word count exceeds 50', () => {
      const html = `<html><body><div>${generateWords(100, 'noparagraph')}</div></body></html>`;
      const result = analyzeContent(createContext(html));
      const issue = result.issues.find(i => i.code === 'NO_PARAGRAPHS');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('warning');
    });

    it('should not flag no paragraphs when word count is 50 or fewer', () => {
      const html = `<html><body><div>${generateWords(30, 'tiny')}</div></body></html>`;
      const result = analyzeContent(createContext(html));
      expect(result.issues.find(i => i.code === 'NO_PARAGRAPHS')).toBeUndefined();
    });

    it('should flag long paragraphs with 200+ words', () => {
      const html = `
        <html><body>
          <p>${generateWords(250, 'verbose')}</p>
          <p>${generateWords(100, 'normal')}</p>
        </body></html>
      `;
      const result = analyzeContent(createContext(html));
      const issue = result.issues.find(i => i.code === 'LONG_PARAGRAPHS');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('info');
      expect(issue!.details?.count).toBe(1);
    });
  });

  describe('keyword stuffing', () => {
    it('should flag keywords with density over 5%', () => {
      // Create content where a single keyword dominates
      // 200 total words, need keyword to appear > 5% of the time (>10 times)
      // Use a non-stop-word with >3 chars
      const stuffed = Array(180).fill('stuffed').join(' ') + ' ' + generateWords(20, 'filler');
      const html = `<html><body><p>${stuffed}</p></body></html>`;
      const result = analyzeContent(createContext(html));
      const issue = result.issues.find(i => i.code === 'KEYWORD_STUFFING');
      expect(issue).toBeDefined();
      expect(issue!.severity).toBe('warning');
      expect(issue!.details?.word).toBe('stuffed');
    });

    it('should not flag well-distributed keyword usage', () => {
      // Use many unique words so no single one exceeds 5% density
      const wordBank = [
        'alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot', 'golf', 'hotel',
        'india', 'juliet', 'kilo', 'lima', 'mike', 'november', 'oscar', 'papa',
        'quebec', 'romeo', 'sierra', 'tango', 'uniform', 'victor', 'whiskey',
        'xray', 'yankee', 'zulu', 'abstract', 'balance', 'capture', 'dynamic',
      ];
      const words = [];
      for (let i = 0; i < 300; i++) {
        words.push(wordBank[i % wordBank.length]);
      }
      const varied = `<html><body><p>${words.join(' ')}</p></body></html>`;
      const result = analyzeContent(createContext(varied));
      expect(result.issues.find(i => i.code === 'KEYWORD_STUFFING')).toBeUndefined();
    });
  });

  describe('script and style exclusion', () => {
    it('should not count script and style content as words', () => {
      const html = `
        <html><body>
          <script>var x = 'this should not be counted as content words anywhere';</script>
          <style>.hidden { display: none; color: red; font: bold; }</style>
          <p>${generateWords(80, 'visible')}</p>
        </body></html>
      `;
      const result = analyzeContent(createContext(html));
      // Should be thin content since only the paragraph words count
      const issue = result.issues.find(i => i.code === 'THIN_CONTENT');
      expect(issue).toBeDefined();
    });
  });
});
