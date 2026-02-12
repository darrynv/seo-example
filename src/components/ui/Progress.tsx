interface ProgressProps {
  value: number;
  max?: number;
  className?: string;
}

function getColor(value: number): string {
  if (value >= 80) return 'bg-success';
  if (value >= 60) return 'bg-warning';
  return 'bg-danger';
}

function getTrackColor(value: number): string {
  if (value >= 80) return 'bg-success/20';
  if (value >= 60) return 'bg-warning/20';
  return 'bg-danger/20';
}

export default function Progress({ value, max = 100, className = '' }: ProgressProps) {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div className={`w-full h-2.5 rounded-full border border-border/55 ${getTrackColor(value)} ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-500 ${getColor(value)}`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}
