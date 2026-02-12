interface ComparisonBarProps {
  label: string;
  yourScore: number;
  competitorScore: number;
  diff: number;
}

function getScoreColor(score: number): string {
  if (score >= 80) return 'bg-success';
  if (score >= 60) return 'bg-warning';
  return 'bg-danger';
}

function getDiffColor(diff: number): string {
  if (diff > 0) return 'text-success-text';
  if (diff < 0) return 'text-danger-text';
  return 'text-muted';
}

export default function ComparisonBar({ label, yourScore, competitorScore, diff }: ComparisonBarProps) {
  return (
    <div className="flex items-center gap-4 py-3">
      <div className="w-28 shrink-0 text-xs font-semibold uppercase tracking-[0.08em] text-foreground">{label}</div>
      <div className="flex-1 flex items-center gap-3">
        {/* Your score bar */}
        <div className="flex-1 flex items-center gap-2">
          <span className="text-sm font-bold w-8 text-right">{yourScore}</span>
          <div className="flex-1 h-3 overflow-hidden rounded-full border border-border/60 bg-border/50">
            <div
              className={`h-full rounded-full transition-all duration-700 ${getScoreColor(yourScore)}`}
              style={{ width: `${yourScore}%` }}
            />
          </div>
        </div>

        {/* Diff indicator */}
        <div className={`w-14 text-center text-sm font-bold ${getDiffColor(diff)}`}>
          {diff > 0 ? `+${diff}` : diff}
        </div>

        {/* Competitor score bar */}
        <div className="flex-1 flex items-center gap-2">
          <div className="flex flex-1 justify-end overflow-hidden rounded-full border border-border/60 bg-border/50 h-3">
            <div
              className={`h-full rounded-full transition-all duration-700 ${getScoreColor(competitorScore)}`}
              style={{ width: `${competitorScore}%` }}
            />
          </div>
          <span className="text-sm font-bold w-8">{competitorScore}</span>
        </div>
      </div>
    </div>
  );
}
