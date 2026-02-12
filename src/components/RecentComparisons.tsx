'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Card from './ui/Card';

interface RecentComparison {
  id: number;
  your_url: string;
  competitor_url: string;
  overall_diff: number;
  created_at: string;
}

function getDiffDisplay(diff: number): { text: string; color: string } {
  if (diff > 0) return { text: `+${diff}`, color: 'text-success-text' };
  if (diff < 0) return { text: `${diff}`, color: 'text-danger-text' };
  return { text: 'Tied', color: 'text-muted' };
}

function SkeletonRow() {
  return (
    <div className="flex items-center justify-between p-3 rounded-lg">
      <div className="flex-1 min-w-0 space-y-2">
        <div className="h-4 w-56 rounded bg-gradient-to-r from-border via-card to-border bg-[length:200%_100%] animate-shimmer" />
        <div className="h-3 w-72 rounded bg-gradient-to-r from-border via-card to-border bg-[length:200%_100%] animate-shimmer" />
      </div>
      <div className="flex items-center gap-3 ml-4">
        <div className="h-6 w-10 rounded bg-gradient-to-r from-border via-card to-border bg-[length:200%_100%] animate-shimmer" />
        <div className="h-3 w-16 rounded bg-gradient-to-r from-border via-card to-border bg-[length:200%_100%] animate-shimmer" />
      </div>
    </div>
  );
}

export default function RecentComparisons() {
  const [comparisons, setComparisons] = useState<RecentComparison[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/comparisons?limit=10')
      .then(res => res.json())
      .then(data => setComparisons(data.comparisons || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Card padding="lg">
        <h3 className="mb-4 text-lg font-semibold">Recent Comparisons</h3>
        <div className="space-y-2">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </div>
      </Card>
    );
  }

  if (comparisons.length === 0) {
    return (
      <Card padding="lg">
        <h3 className="mb-4 text-lg font-semibold">Recent Comparisons</h3>
        <div className="text-center py-8">
          <svg className="mx-auto h-10 w-10 text-muted mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21L3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
          </svg>
          <p className="text-muted text-sm">No comparisons yet. Compare two pages to get started.</p>
        </div>
      </Card>
    );
  }

  return (
    <Card padding="lg">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">Recent Comparisons</h3>
        <span className="rounded-full border border-border/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
          Last 10
        </span>
      </div>
      <div className="space-y-2">
        {comparisons.map(comp => {
          const diff = getDiffDisplay(comp.overall_diff);
          return (
            <Link
              key={comp.id}
              href={`/compare/${comp.id}`}
              className="flex items-center justify-between rounded-xl border border-transparent p-3 transition-all duration-200 hover:border-border/80 hover:bg-background/50 hover:-translate-y-0.5"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">
                  {new URL(comp.your_url).hostname}
                  <span className="text-muted mx-2">vs</span>
                  {new URL(comp.competitor_url).hostname}
                </p>
                <p className="text-xs text-muted truncate">
                  {comp.your_url} vs {comp.competitor_url}
                </p>
              </div>
              <div className="flex items-center gap-3 ml-4">
                <span className={`text-lg font-bold ${diff.color}`}>{diff.text}</span>
                <span className="text-xs text-muted">
                  {new Date(comp.created_at).toLocaleDateString()}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
