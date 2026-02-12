import Card from './ui/Card';

interface HeadingTreePanelProps {
  data: Record<string, unknown>;
}

interface HeadingInfo {
  level: number;
  text: string;
}

export default function HeadingTreePanel({ data }: HeadingTreePanelProps) {
  const headings = (data.headings as HeadingInfo[]) || [];
  const totalCount = (data.totalCount as number) || 0;
  const h1Count = (data.h1Count as number) || 0;

  return (
    <Card padding="lg">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Heading Structure</h3>
        <div className="flex gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
          <span className="rounded-full border border-border/80 px-2.5 py-1">Total: {totalCount}</span>
          <span className="rounded-full border border-border/80 px-2.5 py-1">H1s: {h1Count}</span>
        </div>
      </div>

      {headings.length === 0 ? (
        <div className="text-center py-8">
          <svg className="mx-auto h-10 w-10 text-muted mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" />
          </svg>
          <p className="text-muted text-sm">No headings found</p>
        </div>
      ) : (
        <div className="space-y-1">
          {headings.map((h, i) => (
            <div
              key={i}
              className="flex items-center gap-2 py-1 animate-fade-in-up"
              style={{ paddingLeft: `${(h.level - 1) * 20}px`, animationDelay: `${i * 30}ms` }}
            >
              <span className={`text-xs font-mono px-1.5 py-0.5 rounded ${
                h.level === 1 ? 'bg-info-soft text-info-text' : 'bg-neutral-soft text-neutral-text'
              }`}>
                H{h.level}
              </span>
              <span className="text-sm truncate">{h.text || <em className="text-muted">empty</em>}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
