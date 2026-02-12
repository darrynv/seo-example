import type { CheerioAPI } from 'cheerio';
import type { AnalyzerResult, FetchResult } from '@/types';

export interface AnalyzerContext {
  $: CheerioAPI;
  url: string;
  fetchResult: FetchResult;
}

export type Analyzer = (ctx: AnalyzerContext) => AnalyzerResult;
