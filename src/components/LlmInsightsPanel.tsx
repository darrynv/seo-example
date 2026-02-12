'use client';

import Card from './ui/Card';
import type { LlmInsights } from '@/types';

interface LlmInsightsPanelProps {
  insights: LlmInsights | null;
  title?: string;
}

function formatConfidence(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

export default function LlmInsightsPanel({
  insights,
  title = 'AI Insights',
}: LlmInsightsPanelProps) {
  if (!insights) {
    return (
      <Card padding="lg">
        <div className="flex items-center justify-between gap-4 mb-2">
          <h3 className="text-lg font-semibold">{title}</h3>
          <span className="rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
            unavailable
          </span>
        </div>
        <p className="text-sm text-muted">
          Insights are not available for this analysis.
        </p>
      </Card>
    );
  }

  return (
    <Card padding="lg" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">{title}</h3>
        <div className="flex items-center gap-2 text-xs text-muted">
          <span className="rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em]">
            confidence {formatConfidence(insights.confidence)}
          </span>
          <span className="rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em]">
            {insights.model}
          </span>
        </div>
      </div>

      <p className="text-sm leading-relaxed text-foreground">
        {insights.summary}
      </p>

      {insights.topActions.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-foreground">Top Actions</h4>
          {insights.topActions.map((action, index) => (
            <div key={`${action.title}-${index}`} className="rounded-xl border border-border/75 bg-card/70 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-sm">{action.title}</p>
                <div className="flex gap-2 text-xs">
                  <span className="rounded-full bg-success-soft px-2 py-0.5 font-semibold uppercase tracking-[0.06em] text-success-text">
                    impact {action.impact}
                  </span>
                  <span className="rounded-full bg-warning-soft px-2 py-0.5 font-semibold uppercase tracking-[0.06em] text-warning-text">
                    effort {action.effort}
                  </span>
                </div>
              </div>
              <p className="text-xs text-muted mt-1">{action.rationale}</p>
              <ol className="list-decimal ml-5 mt-2 space-y-1 text-xs text-foreground">
                {action.steps.map((step, stepIndex) => (
                  <li key={`${index}-${stepIndex}`}>{step}</li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}

      {(insights.quickWins.length > 0 || insights.risks.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-sm font-semibold mb-2">Quick Wins</h4>
            {insights.quickWins.length === 0 ? (
              <p className="text-xs text-muted">No quick wins identified.</p>
            ) : (
              <ul className="space-y-1 text-xs">
                {insights.quickWins.map((item, index) => (
                  <li key={`${item}-${index}`} className="text-foreground">• {item}</li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h4 className="text-sm font-semibold mb-2">Risks</h4>
            {insights.risks.length === 0 ? (
              <p className="text-xs text-muted">No notable risks identified.</p>
            ) : (
              <ul className="space-y-1 text-xs">
                {insights.risks.map((item, index) => (
                  <li key={`${item}-${index}`} className="text-foreground">• {item}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
