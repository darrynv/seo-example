'use client';

import { useState } from 'react';
import ScoreOverview from './ScoreOverview';
import IssuesList from './IssuesList';
import MetaTagsPanel from './MetaTagsPanel';
import HeadingTreePanel from './HeadingTreePanel';
import ContentStatsPanel from './ContentStatsPanel';
import TechnicalChecksPanel from './TechnicalChecksPanel';
import RecommendationsPanel from './RecommendationsPanel';
import LlmInsightsPanel from './LlmInsightsPanel';
import type { Audit, Issue, Recommendation, LlmInsights } from '@/types';

interface AuditDashboardProps {
  audit: Audit;
  issues: Issue[];
  recommendations: Recommendation[];
  metaData: Record<string, unknown>;
  headingData: Record<string, unknown>;
  contentData: Record<string, unknown>;
  technicalData: Record<string, unknown>;
  llmInsights: LlmInsights | null;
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
  llmInsights,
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
    <div className="space-y-6">
      {/* Quick stats bar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="panel-shell px-4 py-3 text-center">
          <p className="text-lg font-semibold">{wordCount.toLocaleString()}</p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Words</p>
        </div>
        <div className="panel-shell px-4 py-3 text-center">
          <p className="text-lg font-semibold">{responseTime ? `${responseTime}ms` : '-'}</p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Response Time</p>
        </div>
        <div className="panel-shell px-4 py-3 text-center">
          <p className="text-lg font-semibold">{linkCount}</p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Link Issues</p>
        </div>
        <div className="panel-shell px-4 py-3 text-center">
          <p className="text-lg font-semibold">{imageCount}</p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">Image Issues</p>
        </div>
      </div>

      {/* Tab navigation */}
      <div className="nav-chip flex gap-1.5 overflow-x-auto rounded-full p-1.5">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em] transition-all ${
              activeTab === tab.key
                ? 'bg-accent text-white shadow-[var(--shadow-pill)]'
                : 'text-muted hover:text-foreground'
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
            <LlmInsightsPanel insights={llmInsights} title="AI SEO Insights" />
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
