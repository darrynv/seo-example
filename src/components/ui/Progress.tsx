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
  if (value >= 80) return 'bg-success/10';
  if (value >= 60) return 'bg-warning/10';
  return 'bg-danger/10';
}

export default function Progress({ value, max = 100, className = '' }: ProgressProps) {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div className={`w-full ${getTrackColor(value)} rounded-full h-2 ${className}`}>
      <div
        className={`h-2 rounded-full transition-all duration-500 ${getColor(value)}`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}
