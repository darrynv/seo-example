import type { IssueSeverity } from '@/types';

interface BadgeProps {
  severity: IssueSeverity;
  children: React.ReactNode;
  className?: string;
}

const severityStyles: Record<IssueSeverity, string> = {
  critical: 'bg-danger-soft text-danger-text border border-danger-border/90',
  warning: 'bg-warning-soft text-warning-text border border-warning-border/90',
  info: 'bg-info-soft text-info-text border border-info-border/90',
};

export default function Badge({ severity, children, className = '' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] ${severityStyles[severity]} ${className}`}>
      {children}
    </span>
  );
}
