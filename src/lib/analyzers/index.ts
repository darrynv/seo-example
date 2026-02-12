import * as cheerio from 'cheerio';
import type { AnalysisResults, FetchResult } from '@/types';
import type { AnalyzerContext } from './types';
import { analyzeMeta } from './meta-analyzer';
import { analyzeHeadings } from './heading-analyzer';
import { analyzeContent } from './content-analyzer';
import { analyzeImages } from './image-analyzer';
import { analyzeLinks } from './link-analyzer';
import { analyzeTechnical } from './technical-analyzer';

export function runAnalysis(fetchResult: FetchResult): AnalysisResults {
  const $ = cheerio.load(fetchResult.html);

  const ctx: AnalyzerContext = {
    $,
    url: fetchResult.url,
    fetchResult,
  };

  return {
    meta: analyzeMeta(ctx),
    heading: analyzeHeadings(ctx),
    content: analyzeContent(ctx),
    image: analyzeImages(ctx),
    link: analyzeLinks(ctx),
    technical: analyzeTechnical(ctx),
  };
}
