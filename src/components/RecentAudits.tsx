'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Card from './ui/Card';
import type { Audit } from '@/types';

function getScoreBadge(score: number | null): { bg: string; text: string } {
  if (score === null) return { bg: 'bg-neutral-soft', text: 'text-muted' };
  if (score >= 80) return { bg: 'bg-success-soft', text: 'text-success-text' };
  if (score >= 60) return { bg: 'bg-warning-soft', text: 'text-warning-text' };
  return { bg: 'bg-danger-soft', text: 'text-danger-text' };
}

function SkeletonRow() {
  return (
    <div className="flex items-center justify-between p-3 rounded-lg">
      <div className="flex-1 min-w-0 space-y-2">
        <div className="h-4 w-48 rounded bg-gradient-to-r from-border via-card to-border bg-[length:200%_100%] animate-shimmer" />
        <div className="h-3 w-64 rounded bg-gradient-to-r from-border via-card to-border bg-[length:200%_100%] animate-shimmer" />
      </div>
      <div className="flex items-center gap-3 ml-4">
        <div className="h-6 w-10 rounded-full bg-gradient-to-r from-border via-card to-border bg-[length:200%_100%] animate-shimmer" />
        <div className="h-3 w-16 rounded bg-gradient-to-r from-border via-card to-border bg-[length:200%_100%] animate-shimmer" />
      </div>
    </div>
  );
}

export default function RecentAudits() {
  const [audits, setAudits] = useState<Audit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/audits?limit=10')
      .then(res => res.json())
      .then(data => setAudits(data.audits || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Card padding="lg">
        <h3 className="mb-4 text-lg font-semibold">Recent Audits</h3>
        <div className="space-y-2">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </div>
      </Card>
    );
  }

  if (audits.length === 0) {
    return (
      <Card padding="lg">
        <h3 className="mb-4 text-lg font-semibold">Recent Audits</h3>
        <div className="text-center py-8">
          <svg className="mx-auto h-10 w-10 text-muted mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
          </svg>
          <p className="text-muted text-sm">No audits yet. Analyze a URL to get started.</p>
        </div>
      </Card>
    );
  }

  return (
    <Card padding="lg">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">Recent Audits</h3>
        <span className="rounded-full border border-border/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
          Last 10
        </span>
      </div>
      <div className="space-y-2">
        {audits.map(audit => {
          const badge = getScoreBadge(audit.overall_score);
          return (
            <Link
              key={audit.id}
              href={`/audit/${audit.id}`}
              className="flex items-center justify-between rounded-xl border border-transparent p-3 transition-all duration-200 hover:border-border/80 hover:bg-background/50 hover:-translate-y-0.5"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">
                  {audit.page_title || audit.url}
                </p>
                <p className="text-xs text-muted truncate">{audit.url}</p>
              </div>
              <div className="flex items-center gap-3 ml-4">
                {audit.status === 'completed' && audit.overall_score !== null && (
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${badge.bg} ${badge.text}`}>
                    {audit.overall_score}
                  </span>
                )}
                {audit.status === 'failed' && (
                  <span className="text-xs text-danger-text">Failed</span>
                )}
                {audit.status === 'running' && (
                  <span className="text-xs text-warning-text">Running...</span>
                )}
                <span className="text-xs text-muted">
                  {new Date(audit.created_at).toLocaleDateString()}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
