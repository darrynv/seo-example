import Card from './ui/Card';
import ScoreCard from './ScoreCard';
import Progress from './ui/Progress';

interface ScoreOverviewProps {
  overall: number;
  categories: {
    meta: number;
    heading: number;
    content: number;
    image: number;
    link: number;
    technical: number;
  };
}

const categoryLabels: Record<string, string> = {
  meta: 'Meta Tags',
  heading: 'Headings',
  content: 'Content',
  image: 'Images',
  link: 'Links',
  technical: 'Technical',
};

export default function ScoreOverview({ overall, categories }: ScoreOverviewProps) {
  return (
    <Card padding="lg">
      <div className="flex flex-col md:flex-row items-center gap-8">
        <div className="flex-shrink-0">
          <ScoreCard label="Overall Score" score={overall} size="lg" />
        </div>
        <div className="flex-1 w-full space-y-3">
          {Object.entries(categories).map(([key, score]) => (
            <div key={key} className="flex items-center gap-3">
              <span className="text-sm font-medium text-foreground w-24 shrink-0">
                {categoryLabels[key] || key}
              </span>
              <div className="flex-1">
                <Progress value={score} />
              </div>
              <span className="text-sm font-bold w-8 text-right tabular-nums">{score}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
