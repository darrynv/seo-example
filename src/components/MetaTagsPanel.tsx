import Card from './ui/Card';

interface MetaTagsPanelProps {
  data: Record<string, unknown>;
}

function MetaRow({ label, value, index }: { label: string; value: unknown; index: number }) {
  const display = value === null || value === undefined ? 'Not set' : String(value);
  const isMissing = value === null || value === undefined || value === false;

  return (
    <div
      className="flex items-start gap-3 py-2 border-b border-border last:border-0 animate-fade-in-up"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <span className="w-36 flex-shrink-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{label}</span>
      <span className={`text-sm break-all ${isMissing ? 'text-danger-text italic' : ''}`}>
        {display}
      </span>
    </div>
  );
}

export default function MetaTagsPanel({ data }: MetaTagsPanelProps) {
  const rows = [
    { label: 'Title', value: data.title },
    { label: 'Description', value: data.description },
    { label: 'Canonical URL', value: data.canonical },
    { label: 'Viewport', value: data.viewport },
    { label: 'Charset', value: data.charset ? 'Present' : null },
    { label: 'Language', value: data.lang },
    { label: 'OG Title', value: data.ogTitle },
    { label: 'OG Description', value: data.ogDescription },
    { label: 'OG Image', value: data.ogImage },
  ];

  return (
    <Card padding="lg">
      <h3 className="text-lg font-semibold mb-4">Meta Tags</h3>
      <div>
        {rows.map((row, i) => (
          <MetaRow key={row.label} label={row.label} value={row.value} index={i} />
        ))}
      </div>
    </Card>
  );
}
