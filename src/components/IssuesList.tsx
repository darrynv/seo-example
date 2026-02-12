'use client';

import Card from './ui/Card';
import Badge from './ui/Badge';
import type { Issue, IssueSeverity, IssueCategory } from '@/types';

interface IssuesListProps {
  issues: Issue[];
}

const categoryLabels: Record<IssueCategory, string> = {
  meta: 'Meta Tags',
  heading: 'Headings',
  content: 'Content',
  image: 'Images',
  link: 'Links',
  technical: 'Technical',
};

function groupByCategory(issues: Issue[]): Record<IssueCategory, Issue[]> {
  const groups: Record<string, Issue[]> = {};
  for (const issue of issues) {
    if (!groups[issue.category]) groups[issue.category] = [];
    groups[issue.category].push(issue);
  }
  return groups as Record<IssueCategory, Issue[]>;
}

function severityCount(issues: Issue[], severity: IssueSeverity): number {
  return issues.filter(i => i.severity === severity).length;
}

export default function IssuesList({ issues }: IssuesListProps) {
  const grouped = groupByCategory(issues);

  return (
    <Card padding="lg">
      <h3 className="text-lg font-semibold mb-4">Issues ({issues.length})</h3>

      {issues.length === 0 ? (
        <div className="text-center py-8">
          <svg className="mx-auto h-10 w-10 text-muted mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-muted text-sm">No issues found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {Object.entries(grouped).map(([category, catIssues]) => {
            const critical = severityCount(catIssues, 'critical');
            const warning = severityCount(catIssues, 'warning');
            const info = severityCount(catIssues, 'info');

            return (
              <details key={category} className="group rounded-xl border border-transparent px-2 open:border-border/80 open:bg-background/35">
                <summary className="flex items-center gap-3 py-2 cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden">
                  <svg className="w-4 h-4 text-muted transition-transform duration-200 group-open:rotate-180 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                  <span className="text-sm font-semibold flex-1">
                    {categoryLabels[category as IssueCategory]} ({catIssues.length})
                  </span>
                  <div className="flex gap-1.5">
                    {critical > 0 && <Badge severity="critical">{critical}</Badge>}
                    {warning > 0 && <Badge severity="warning">{warning}</Badge>}
                    {info > 0 && <Badge severity="info">{info}</Badge>}
                  </div>
                </summary>
                <div className="ml-7 space-y-2 pb-3 pt-2">
                  {catIssues.map((issue) => (
                    <div
                      key={issue.id}
                      className="flex items-start gap-3 rounded-xl border border-border/65 bg-card/70 p-3 animate-fade-in-up"
                    >
                      <Badge severity={issue.severity}>{issue.severity}</Badge>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{issue.message}</p>
                        <p className="text-xs text-muted mt-1">
                          {issue.code}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </details>
            );
          })}
        </div>
      )}
    </Card>
  );
}
