import type { IssueCategory } from '@/types';

interface WinLossCardProps {
  type: 'win' | 'loss' | 'tie';
  category: IssueCategory;
  message: string;
}

const CATEGORY_LABELS: Record<IssueCategory, string> = {
  meta: 'Meta',
  heading: 'Headings',
  content: 'Content',
  image: 'Images',
  link: 'Links',
  technical: 'Technical',
};

export default function WinLossCard({ type, category, message }: WinLossCardProps) {
  const styles = {
    win: {
      border: 'border-success-border',
      bg: 'bg-success-soft',
      icon: '\u2713',
      iconColor: 'text-success-text',
    },
    loss: {
      border: 'border-danger-border',
      bg: 'bg-danger-soft',
      icon: '\u2717',
      iconColor: 'text-danger-text',
    },
    tie: {
      border: 'border-border',
      bg: 'bg-card',
      icon: '=',
      iconColor: 'text-muted',
    },
  };

  const s = styles[type];

  return (
    <div className={`flex items-start gap-3 p-3 rounded-lg border ${s.border} ${s.bg}`}>
      <span className={`text-lg font-bold ${s.iconColor} shrink-0 w-6 text-center`}>
        {s.icon}
      </span>
      <div className="min-w-0">
        <span className="text-xs font-medium text-muted uppercase tracking-wide">
          {CATEGORY_LABELS[category]}
        </span>
        <p className="text-sm text-foreground">{message}</p>
      </div>
    </div>
  );
}
