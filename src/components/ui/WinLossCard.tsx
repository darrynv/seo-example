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
      bg: 'bg-card/75',
      icon: '=',
      iconColor: 'text-muted',
    },
  };

  const s = styles[type];

  return (
    <div className={`flex items-start gap-3 rounded-xl border p-3 ${s.border} ${s.bg}`}>
      <span className={`text-lg font-bold ${s.iconColor} shrink-0 w-6 text-center`}>
        {s.icon}
      </span>
      <div className="min-w-0">
        <span className="text-[11px] font-semibold text-muted uppercase tracking-[0.08em]">
          {CATEGORY_LABELS[category]}
        </span>
        <p className="text-sm text-foreground">{message}</p>
      </div>
    </div>
  );
}
