import Card from './ui/Card';

interface TechnicalChecksPanelProps {
  data: Record<string, unknown>;
}

function CheckItem({ label, passed, detail, index }: { label: string; passed: boolean; detail?: string; index: number }) {
  return (
    <div
      className="flex items-center justify-between py-2 border-b border-border last:border-0 animate-fade-in-up"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <div className="flex items-center gap-2">
        <span className={`text-lg ${passed ? 'text-success-text' : 'text-danger-text'}`}>
          {passed ? '\u2713' : '\u2717'}
        </span>
        <span className="text-sm">{label}</span>
      </div>
      {detail && <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{detail}</span>}
    </div>
  );
}

export default function TechnicalChecksPanel({ data }: TechnicalChecksPanelProps) {
  const responseTimeMs = data.responseTimeMs as number | undefined;

  const checks = [
    { label: 'HTTPS', passed: !!data.isHttps },
    { label: 'DOCTYPE', passed: !!data.hasDoctype },
    { label: 'Viewport Meta', passed: !!data.hasViewport },
    { label: 'Structured Data', passed: !!data.hasStructuredData },
    { label: 'Favicon', passed: !!data.hasFavicon },
    {
      label: 'Response Time',
      passed: responseTimeMs !== undefined && responseTimeMs < 3000,
      detail: responseTimeMs ? `${responseTimeMs}ms` : undefined,
    },
  ];

  return (
    <Card padding="lg">
      <h3 className="text-lg font-semibold mb-4">Technical Checks</h3>
      <div>
        {checks.map((check, i) => (
          <CheckItem key={check.label} label={check.label} passed={check.passed} detail={check.detail} index={i} />
        ))}
        {typeof data.robotsDirective === 'string' && data.robotsDirective && (
          <CheckItem
            label="Robots Directive"
            passed={!data.robotsDirective.includes('noindex')}
            detail={data.robotsDirective}
            index={checks.length}
          />
        )}
      </div>
    </Card>
  );
}
