import type {
  AnalysisResults,
  ScoringResult,
  IssueCategory,
  ComparisonDiff,
  ComparisonEntry,
  ElementComparison,
} from '@/types';

const CATEGORY_LABELS: Record<IssueCategory, string> = {
  meta: 'Meta Tags',
  heading: 'Headings',
  content: 'Content',
  image: 'Images',
  link: 'Links',
  technical: 'Technical',
};

const CATEGORIES: IssueCategory[] = ['meta', 'heading', 'content', 'image', 'link', 'technical'];

export interface ComparisonOutput {
  overallDiff: number;
  categoryDiffs: ComparisonDiff[];
  wins: ComparisonEntry[];
  losses: ComparisonEntry[];
  ties: ComparisonEntry[];
  elementComparisons: ElementComparison[];
}

export function buildComparison(
  yourAnalysis: AnalysisResults,
  yourScores: ScoringResult,
  competitorAnalysis: AnalysisResults,
  competitorScores: ScoringResult,
): ComparisonOutput {
  const overallDiff = yourScores.overall - competitorScores.overall;

  const categoryDiffs = buildCategoryDiffs(yourScores, competitorScores);
  const { wins, losses, ties } = buildWinsAndLosses(yourAnalysis, competitorAnalysis);
  const elementComparisons = buildElementComparisons(yourAnalysis, competitorAnalysis);

  return { overallDiff, categoryDiffs, wins, losses, ties, elementComparisons };
}

function buildCategoryDiffs(yours: ScoringResult, theirs: ScoringResult): ComparisonDiff[] {
  return CATEGORIES.map(cat => ({
    category: cat,
    label: CATEGORY_LABELS[cat],
    yourScore: yours.categories[cat],
    competitorScore: theirs.categories[cat],
    diff: yours.categories[cat] - theirs.categories[cat],
  }));
}

function buildWinsAndLosses(
  yours: AnalysisResults,
  theirs: AnalysisResults,
): { wins: ComparisonEntry[]; losses: ComparisonEntry[]; ties: ComparisonEntry[] } {
  const wins: ComparisonEntry[] = [];
  const losses: ComparisonEntry[] = [];
  const ties: ComparisonEntry[] = [];

  for (const cat of CATEGORIES) {
    const yourIssues = yours[cat].issues;
    const theirIssues = theirs[cat].issues;

    const yourCodes = new Set(yourIssues.map(i => i.code));
    const theirCodes = new Set(theirIssues.map(i => i.code));

    // Wins: issues competitor has that you don't
    for (const issue of theirIssues) {
      if (!yourCodes.has(issue.code)) {
        wins.push({
          type: 'win',
          category: cat,
          message: `You don't have: ${issue.message}`,
          code: issue.code,
        });
      }
    }

    // Losses: issues you have that competitor doesn't
    for (const issue of yourIssues) {
      if (!theirCodes.has(issue.code)) {
        losses.push({
          type: 'loss',
          category: cat,
          message: issue.message,
          code: issue.code,
        });
      }
    }

    // Ties: issues both have
    for (const issue of yourIssues) {
      if (theirCodes.has(issue.code)) {
        ties.push({
          type: 'tie',
          category: cat,
          message: issue.message,
          code: issue.code,
        });
      }
    }
  }

  return { wins, losses, ties };
}

function buildElementComparisons(yours: AnalysisResults, theirs: AnalysisResults): ElementComparison[] {
  const comparisons: ElementComparison[] = [];

  // Meta comparisons
  const yourTitle = yours.meta.data.title as string | null;
  const theirTitle = theirs.meta.data.title as string | null;
  comparisons.push({
    label: 'Title Length',
    category: 'meta',
    yours: yourTitle ? yourTitle.length : null,
    theirs: theirTitle ? theirTitle.length : null,
    winner: compareTitleLength(yourTitle, theirTitle),
  });

  const yourDesc = yours.meta.data.description as string | null;
  const theirDesc = theirs.meta.data.description as string | null;
  comparisons.push({
    label: 'Meta Description Length',
    category: 'meta',
    yours: yourDesc ? yourDesc.length : null,
    theirs: theirDesc ? theirDesc.length : null,
    winner: comparePresence(yourDesc, theirDesc),
  });

  // Content comparisons
  const yourWordCount = yours.content.data.wordCount as number | null;
  const theirWordCount = theirs.content.data.wordCount as number | null;
  comparisons.push({
    label: 'Word Count',
    category: 'content',
    yours: yourWordCount,
    theirs: theirWordCount,
    winner: compareHigherBetter(yourWordCount, theirWordCount),
  });

  // Heading comparisons
  const yourH1Count = yours.heading.data.h1Count as number | null;
  const theirH1Count = theirs.heading.data.h1Count as number | null;
  comparisons.push({
    label: 'H1 Tags',
    category: 'heading',
    yours: yourH1Count ?? 0,
    theirs: theirH1Count ?? 0,
    winner: compareH1Count(yourH1Count ?? 0, theirH1Count ?? 0),
  });

  // Image comparisons
  const yourImgCount = yours.image.data.totalImages as number | undefined;
  const theirImgCount = theirs.image.data.totalImages as number | undefined;
  if (yourImgCount !== undefined || theirImgCount !== undefined) {
    comparisons.push({
      label: 'Total Images',
      category: 'image',
      yours: yourImgCount ?? 0,
      theirs: theirImgCount ?? 0,
      winner: compareHigherBetter(yourImgCount ?? 0, theirImgCount ?? 0),
    });
  }

  // Link comparisons
  const yourInternalLinks = yours.link.data.internalCount as number | undefined;
  const theirInternalLinks = theirs.link.data.internalCount as number | undefined;
  if (yourInternalLinks !== undefined || theirInternalLinks !== undefined) {
    comparisons.push({
      label: 'Internal Links',
      category: 'link',
      yours: yourInternalLinks ?? 0,
      theirs: theirInternalLinks ?? 0,
      winner: compareHigherBetter(yourInternalLinks ?? 0, theirInternalLinks ?? 0),
    });
  }

  // Technical comparisons
  const yourResponseTime = yours.technical.data.responseTimeMs as number | null;
  const theirResponseTime = theirs.technical.data.responseTimeMs as number | null;
  if (yourResponseTime !== null || theirResponseTime !== null) {
    comparisons.push({
      label: 'Response Time (ms)',
      category: 'technical',
      yours: yourResponseTime,
      theirs: theirResponseTime,
      winner: compareLowerBetter(yourResponseTime, theirResponseTime),
    });
  }

  return comparisons;
}

function compareHigherBetter(yours: number | null, theirs: number | null): 'yours' | 'theirs' | 'tie' | null {
  if (yours === null && theirs === null) return null;
  if (yours === null) return 'theirs';
  if (theirs === null) return 'yours';
  if (yours > theirs) return 'yours';
  if (theirs > yours) return 'theirs';
  return 'tie';
}

function compareLowerBetter(yours: number | null, theirs: number | null): 'yours' | 'theirs' | 'tie' | null {
  if (yours === null && theirs === null) return null;
  if (yours === null) return 'theirs';
  if (theirs === null) return 'yours';
  if (yours < theirs) return 'yours';
  if (theirs < yours) return 'theirs';
  return 'tie';
}

function comparePresence(yours: string | null, theirs: string | null): 'yours' | 'theirs' | 'tie' | null {
  if (yours && theirs) return 'tie';
  if (yours) return 'yours';
  if (theirs) return 'theirs';
  return null;
}

function compareTitleLength(yours: string | null, theirs: string | null): 'yours' | 'theirs' | 'tie' | null {
  if (!yours && !theirs) return null;
  if (!yours) return 'theirs';
  if (!theirs) return 'yours';
  // Ideal title length is 50-60 characters
  const yourDist = Math.abs(yours.length - 55);
  const theirDist = Math.abs(theirs.length - 55);
  if (yourDist < theirDist) return 'yours';
  if (theirDist < yourDist) return 'theirs';
  return 'tie';
}

function compareH1Count(yours: number, theirs: number): 'yours' | 'theirs' | 'tie' | null {
  // Ideal is exactly 1 H1
  const yourDist = Math.abs(yours - 1);
  const theirDist = Math.abs(theirs - 1);
  if (yourDist < theirDist) return 'yours';
  if (theirDist < yourDist) return 'theirs';
  return 'tie';
}
