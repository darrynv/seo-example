import * as cheerio from 'cheerio';
import type { AnalyzerContext } from './types';
import type { AnalyzerResult, AnalyzerIssue } from '@/types';

export function analyzeContent(ctx: AnalyzerContext): AnalyzerResult {
  // Clone the DOM to avoid mutating the shared cheerio instance
  const $ = cheerio.load(ctx.fetchResult.html);
  const issues: AnalyzerIssue[] = [];

  // Extract visible text content (safe to remove from clone)
  $('script, style, noscript').remove();
  const bodyText = $('body').text();
  const cleanText = bodyText.replace(/\s+/g, ' ').trim();
  const words = cleanText.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;

  // Word count checks
  if (wordCount < 100) {
    issues.push({ category: 'content', severity: 'critical', code: 'THIN_CONTENT', message: `Page has very little content (${wordCount} words). Aim for at least 300 words.`, details: { wordCount } });
  } else if (wordCount < 300) {
    issues.push({ category: 'content', severity: 'warning', code: 'LOW_WORD_COUNT', message: `Page has limited content (${wordCount} words). Consider expanding to 300+ words.`, details: { wordCount } });
  }

  // Paragraph analysis
  const paragraphs = $('p');
  const paragraphCount = paragraphs.length;

  if (paragraphCount === 0 && wordCount > 50) {
    issues.push({ category: 'content', severity: 'warning', code: 'NO_PARAGRAPHS', message: 'Content is not structured with paragraph tags' });
  }

  // Check for very long paragraphs
  let longParagraphCount = 0;
  paragraphs.each((_, el) => {
    const text = $(el).text().trim();
    const pWords = text.split(/\s+/).filter(w => w.length > 0);
    if (pWords.length > 200) {
      longParagraphCount++;
    }
  });

  if (longParagraphCount > 0) {
    issues.push({ category: 'content', severity: 'info', code: 'LONG_PARAGRAPHS', message: `Found ${longParagraphCount} paragraph(s) with 200+ words. Consider breaking them up.`, details: { count: longParagraphCount } });
  }

  // Keyword density (top 10 words, excluding common stop words)
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'can', 'shall', 'it', 'its', 'this', 'that',
    'these', 'those', 'i', 'you', 'he', 'she', 'we', 'they', 'me', 'him',
    'her', 'us', 'them', 'my', 'your', 'his', 'our', 'their', 'not', 'no',
    'from', 'as', 'if', 'so', 'than', 'too', 'very', 'just', 'about',
    'all', 'also', 'how', 'more', 'some', 'any', 'each', 'which', 'what',
    'when', 'where', 'who', 'whom', 'why', 'up', 'out',
  ]);

  const wordFreq = new Map<string, number>();
  for (const word of words) {
    const lower = word.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (lower.length > 2 && !stopWords.has(lower)) {
      wordFreq.set(lower, (wordFreq.get(lower) || 0) + 1);
    }
  }

  const topKeywords = [...wordFreq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word, count]) => ({
      word,
      count,
      density: Number(((count / Math.max(wordCount, 1)) * 100).toFixed(2)),
    }));

  // Check for keyword stuffing
  for (const kw of topKeywords) {
    if (kw.density > 5) {
      issues.push({
        category: 'content',
        severity: 'warning',
        code: 'KEYWORD_STUFFING',
        message: `Keyword "${kw.word}" appears ${kw.count} times (${kw.density}% density). This may be considered keyword stuffing.`,
        details: { word: kw.word, count: kw.count, density: kw.density },
      });
    }
  }

  const score = calculateScore(issues);

  return {
    score,
    issues,
    data: {
      wordCount,
      paragraphCount,
      topKeywords,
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
