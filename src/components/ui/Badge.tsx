import type { IssueSeverity } from '@/types';

interface BadgeProps {
  severity: IssueSeverity;
  children: React.ReactNode;
  className?: string;
}

const severityStyles: Record<IssueSeverity, string> = {
  critical: 'bg-danger-soft text-danger-text',
  warning: 'bg-warning-soft text-warning-text',
  info: 'bg-info-soft text-info-text',
};

export default function Badge({ severity, children, className = '' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${severityStyles[severity]} ${className}`}>
      {children}
    </span>
  );
}
