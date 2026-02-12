import Card from './ui/Card';
import Badge from './ui/Badge';
import type { Recommendation, IssueCategory } from '@/types';

interface RecommendationsPanelProps {
  recommendations: Recommendation[];
}

const categoryLabels: Record<IssueCategory, string> = {
  meta: 'Meta Tags',
  heading: 'Headings',
  content: 'Content',
  image: 'Images',
  link: 'Links',
  technical: 'Technical',
};

export default function RecommendationsPanel({ recommendations }: RecommendationsPanelProps) {
  return (
    <Card padding="lg">
      <h3 className="text-lg font-semibold mb-4">Recommendations</h3>

      {recommendations.length === 0 ? (
        <div className="text-center py-8">
          <svg className="mx-auto h-10 w-10 text-muted mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
          </svg>
          <p className="text-muted text-sm">
            No recommendations — your page looks great!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {recommendations.map((rec, i) => (
            <div
              key={`${rec.priority}-${rec.category}-${rec.code}`}
              className="flex items-start gap-3 rounded-xl border border-border/70 bg-card/72 p-3 animate-fade-in-up"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <span className="text-sm font-mono text-muted w-6 flex-shrink-0">
                {rec.priority}.
              </span>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Badge severity={rec.severity}>{rec.severity}</Badge>
                  <span className="text-xs text-muted">{categoryLabels[rec.category]}</span>
                </div>
                <p className="text-sm">{rec.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
