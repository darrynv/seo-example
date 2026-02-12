'use client';

import { useState } from 'react';
import ScoreOverview from './ScoreOverview';
import IssuesList from './IssuesList';
import MetaTagsPanel from './MetaTagsPanel';
import HeadingTreePanel from './HeadingTreePanel';
import ContentStatsPanel from './ContentStatsPanel';
import TechnicalChecksPanel from './TechnicalChecksPanel';
import RecommendationsPanel from './RecommendationsPanel';
import type { Audit, Issue, Recommendation } from '@/types';

interface AuditDashboardProps {
  audit: Audit;
  issues: Issue[];
  recommendations: Recommendation[];
  metaData: Record<string, unknown>;
  headingData: Record<string, unknown>;
  contentData: Record<string, unknown>;
  technicalData: Record<string, unknown>;
}

type Tab = 'overview' | 'meta' | 'headings' | 'content' | 'technical' | 'recommendations';

const tabs: { key: Tab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'meta', label: 'Meta Tags' },
  { key: 'headings', label: 'Headings' },
  { key: 'content', label: 'Content' },
  { key: 'technical', label: 'Technical' },
  { key: 'recommendations', label: 'Recommendations' },
];

export default function AuditDashboard({
  audit,
  issues,
  recommendations,
  metaData,
  headingData,
  contentData,
  technicalData,
}: AuditDashboardProps) {
  const [activeTab, setActiveTab] = useState<Tab>('overview');

  const categories = {
    meta: audit.meta_score ?? 0,
    heading: audit.heading_score ?? 0,
    content: audit.content_score ?? 0,
    image: audit.image_score ?? 0,
    link: audit.link_score ?? 0,
    technical: audit.technical_score ?? 0,
  };

  const wordCount = (contentData.wordCount as number) || 0;
  const responseTime = audit.response_time_ms;
  const linkCount = issues.filter(i => i.category === 'link').length;
  const imageCount = issues.filter(i => i.category === 'image').length;

  return (
    <div>
      {/* Quick stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="bg-card border border-border rounded-lg px-4 py-3 text-center">
          <p className="text-lg font-bold">{wordCount.toLocaleString()}</p>
          <p className="text-xs text-muted">Words</p>
        </div>
        <div className="bg-card border border-border rounded-lg px-4 py-3 text-center">
          <p className="text-lg font-bold">{responseTime ? `${responseTime}ms` : '-'}</p>
          <p className="text-xs text-muted">Response Time</p>
        </div>
        <div className="bg-card border border-border rounded-lg px-4 py-3 text-center">
          <p className="text-lg font-bold">{linkCount}</p>
          <p className="text-xs text-muted">Link Issues</p>
        </div>
        <div className="bg-card border border-border rounded-lg px-4 py-3 text-center">
          <p className="text-lg font-bold">{imageCount}</p>
          <p className="text-xs text-muted">Image Issues</p>
        </div>
      </div>

      {/* Tab navigation */}
      <div className="flex gap-1 mb-6 overflow-x-auto border-b border-border">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px ${
              activeTab === tab.key
                ? 'border-accent text-accent'
                : 'border-transparent text-muted hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div key={activeTab} className="space-y-6 animate-fade-in-up">
        {activeTab === 'overview' && (
          <>
            <ScoreOverview overall={audit.overall_score ?? 0} categories={categories} />
            <IssuesList issues={issues} />
          </>
        )}
        {activeTab === 'meta' && <MetaTagsPanel data={metaData} />}
        {activeTab === 'headings' && <HeadingTreePanel data={headingData} />}
        {activeTab === 'content' && <ContentStatsPanel data={contentData} />}
        {activeTab === 'technical' && <TechnicalChecksPanel data={technicalData} />}
        {activeTab === 'recommendations' && <RecommendationsPanel recommendations={recommendations} />}
      </div>
    </div>
  );
}
