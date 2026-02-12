import Card from './ui/Card';

interface ContentStatsPanelProps {
  data: Record<string, unknown>;
}

interface KeywordInfo {
  word: string;
  count: number;
  density: number;
}

export default function ContentStatsPanel({ data }: ContentStatsPanelProps) {
  const wordCount = (data.wordCount as number) || 0;
  const paragraphCount = (data.paragraphCount as number) || 0;
  const topKeywords = (data.topKeywords as KeywordInfo[]) || [];

  return (
    <Card padding="lg">
      <h3 className="text-lg font-semibold mb-4">Content Analysis</h3>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="animate-fade-in-up rounded-xl border border-border/70 bg-card/70 p-3">
          <p className="text-2xl font-semibold">{wordCount.toLocaleString()}</p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Words</p>
        </div>
        <div className="animate-fade-in-up rounded-xl border border-border/70 bg-card/70 p-3" style={{ animationDelay: '50ms' }}>
          <p className="text-2xl font-semibold">{paragraphCount}</p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Paragraphs</p>
        </div>
      </div>

      {topKeywords.length > 0 && (
        <>
          <h4 className="text-sm font-medium mb-2">Top Keywords</h4>
          <div className="space-y-2">
            {topKeywords.map((kw, i) => (
              <div
                key={kw.word}
                className="flex items-center gap-3 animate-fade-in-up"
                style={{ animationDelay: `${(i + 2) * 50}ms` }}
              >
                <span className="text-sm w-24 truncate font-mono">{kw.word}</span>
                <div className="flex-1 h-2 bg-border rounded-full overflow-hidden">
                  <div
                    className="h-full bg-accent rounded-full"
                    style={{ width: `${Math.min(kw.density * 20, 100)}%` }}
                  />
                </div>
                <span className="text-xs text-muted w-20 text-right">
                  {kw.count}x ({kw.density}%)
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
