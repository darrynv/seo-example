'use client';

import { useState } from 'react';
import Card from './ui/Card';
import ScoreCard from './ScoreCard';
import ComparisonBar from './ui/ComparisonBar';
import WinLossCard from './ui/WinLossCard';
import LlmInsightsPanel from './LlmInsightsPanel';
import type { Audit, ScoringResult, LlmInsights } from '@/types';
import type { ComparisonOutput } from '@/lib/scoring/comparator';

interface ComparisonDashboardProps {
  yourAudit: Audit;
  competitorAudit: Audit;
  yourScores: ScoringResult;
  competitorScores: ScoringResult;
  comparison: ComparisonOutput;
  llmInsights: LlmInsights | null;
}

type Tab = 'overview' | 'wins-losses' | 'details';

const tabs: { key: Tab; label: string }[] = [
  { key: 'overview', label: 'Score Comparison' },
  { key: 'wins-losses', label: 'Wins & Losses' },
  { key: 'details', label: 'Element Details' },
];

function getDiffColor(diff: number): string {
  if (diff > 0) return 'text-success-text';
  if (diff < 0) return 'text-danger-text';
  return 'text-muted';
}

function getDiffText(diff: number): string {
  if (diff > 0) return `+${diff} ahead`;
  if (diff < 0) return `${Math.abs(diff)} behind`;
  return 'Tied';
}

export default function ComparisonDashboard({
  yourAudit,
  competitorAudit,
  yourScores,
  competitorScores,
  comparison,
  llmInsights,
}: ComparisonDashboardProps) {
  const [activeTab, setActiveTab] = useState<Tab>('overview');

  return (
    <div>
      {/* Overall score header */}
      <Card padding="lg" className="mb-6">
        <div className="flex flex-col md:flex-row items-center justify-around gap-8">
          <div className="text-center">
            <p className="mb-2 max-w-[200px] truncate text-xs font-semibold uppercase tracking-[0.08em] text-muted">
              {yourAudit.page_title || new URL(yourAudit.url).hostname}
            </p>
            <ScoreCard label="Your Score" score={yourScores.overall} size="lg" />
          </div>

          <div className="text-center">
            <p className={`text-3xl font-semibold ${getDiffColor(comparison.overallDiff)}`}>
              {comparison.overallDiff > 0 ? '+' : ''}{comparison.overallDiff}
            </p>
            <p className={`text-sm ${getDiffColor(comparison.overallDiff)}`}>
              {getDiffText(comparison.overallDiff)}
            </p>
            <div className="mt-2 flex gap-4 text-sm">
              <span className="text-success-text">{comparison.wins.length} wins</span>
              <span className="text-danger-text">{comparison.losses.length} losses</span>
              <span className="text-muted">{comparison.ties.length} ties</span>
            </div>
          </div>

          <div className="text-center">
            <p className="mb-2 max-w-[200px] truncate text-xs font-semibold uppercase tracking-[0.08em] text-muted">
              {competitorAudit.page_title || new URL(competitorAudit.url).hostname}
            </p>
            <ScoreCard label="Their Score" score={competitorScores.overall} size="lg" />
          </div>
        </div>
      </Card>

      <div className="mb-6">
        <LlmInsightsPanel insights={llmInsights} title="AI Competitive Insights" />
      </div>

      {/* Tab navigation */}
      <div className="nav-chip mb-6 flex gap-1.5 overflow-x-auto rounded-full p-1.5">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em] transition-all ${
              activeTab === tab.key
                ? 'bg-accent text-white shadow-[var(--shadow-pill)]'
                : 'text-muted hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div key={activeTab} className="animate-fade-in-up">
        {activeTab === 'overview' && (
          <Card padding="lg">
            <div className="mb-4">
              <div className="flex justify-between text-sm font-medium text-muted mb-2">
                <span>Your Page</span>
                <span>Diff</span>
                <span>Competitor</span>
              </div>
            </div>
            {comparison.categoryDiffs.map(diff => (
              <ComparisonBar
                key={diff.category}
                label={diff.label}
                yourScore={diff.yourScore}
                competitorScore={diff.competitorScore}
                diff={diff.diff}
              />
            ))}
          </Card>
        )}

        {activeTab === 'wins-losses' && (
          <div className="space-y-6">
            {comparison.wins.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-success-text mb-3">
                  Wins ({comparison.wins.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {comparison.wins.map((entry, i) => (
                    <WinLossCard key={i} type="win" category={entry.category} message={entry.message} />
                  ))}
                </div>
              </div>
            )}

            {comparison.losses.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-danger-text mb-3">
                  Losses ({comparison.losses.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {comparison.losses.map((entry, i) => (
                    <WinLossCard key={i} type="loss" category={entry.category} message={entry.message} />
                  ))}
                </div>
              </div>
            )}

            {comparison.ties.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-muted mb-3">
                  Shared Issues ({comparison.ties.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {comparison.ties.map((entry, i) => (
                    <WinLossCard key={i} type="tie" category={entry.category} message={entry.message} />
                  ))}
                </div>
              </div>
            )}

            {comparison.wins.length === 0 && comparison.losses.length === 0 && comparison.ties.length === 0 && (
              <Card padding="lg">
                <p className="text-center text-muted">No issues found on either page.</p>
              </Card>
            )}
          </div>
        )}

        {activeTab === 'details' && (
          <Card padding="lg">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-2 font-medium text-muted">Element</th>
                    <th className="text-left py-3 px-2 font-medium text-muted">Category</th>
                    <th className="text-right py-3 px-2 font-medium text-muted">Yours</th>
                    <th className="text-right py-3 px-2 font-medium text-muted">Theirs</th>
                    <th className="text-center py-3 px-2 font-medium text-muted">Winner</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.elementComparisons.map((elem, i) => (
                    <tr key={i} className="border-b border-border last:border-0">
                      <td className="py-3 px-2 font-medium">{elem.label}</td>
                      <td className="py-3 px-2 text-muted capitalize">{elem.category}</td>
                      <td className="py-3 px-2 text-right">{elem.yours ?? '-'}</td>
                      <td className="py-3 px-2 text-right">{elem.theirs ?? '-'}</td>
                      <td className="py-3 px-2 text-center">
                        {elem.winner === 'yours' && <span className="text-success-text font-bold">You</span>}
                        {elem.winner === 'theirs' && <span className="text-danger-text font-bold">Them</span>}
                        {elem.winner === 'tie' && <span className="text-muted">Tie</span>}
                        {elem.winner === null && <span className="text-muted">-</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
