'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Button from './ui/Button';
import Card from './ui/Card';

export default function CompareForm() {
  const [url, setUrl] = useState('');
  const [competitorUrl, setCompetitorUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function normalizeUrl(value: string): string {
    const trimmed = value.trim();
    return trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
  }

  function validateClientSide(value: string, label: string): string | null {
    if (!value.trim()) return `Please enter a ${label}`;
    try {
      const parsed = new URL(normalizeUrl(value));
      if (!['http:', 'https:'].includes(parsed.protocol)) return `Only HTTP/HTTPS URLs are supported for ${label}`;
    } catch {
      return `Please enter a valid ${label}`;
    }
    return null;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const urlError = validateClientSide(url, 'URL');
    if (urlError) { setError(urlError); return; }

    const compError = validateClientSide(competitorUrl, 'competitor URL');
    if (compError) { setError(compError); return; }

    setLoading(true);

    try {
      const response = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: normalizeUrl(url),
          competitorUrl: normalizeUrl(competitorUrl),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Comparison failed');
        return;
      }

      router.push(data.redirect);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card padding="lg" className="w-full max-w-2xl mx-auto shadow-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Your Page</label>
            <input
              type="text"
              placeholder="yoursite.com/page"
              value={url}
              onChange={(e) => { setUrl(e.target.value); setError(null); }}
              disabled={loading}
              aria-label="Your URL"
              className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all duration-200 text-sm"
            />
          </div>
          <div className="hidden sm:flex items-center justify-center pb-0.5">
            <span className="text-xs font-bold text-muted bg-border rounded-full w-8 h-8 flex items-center justify-center">VS</span>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Competitor Page</label>
            <input
              type="text"
              placeholder="competitor.com/page"
              value={competitorUrl}
              onChange={(e) => { setCompetitorUrl(e.target.value); setError(null); }}
              disabled={loading}
              aria-label="Competitor URL"
              className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all duration-200 text-sm"
            />
          </div>
        </div>
        <div className="text-center pt-2">
          <Button type="submit" loading={loading} size="md">
            {loading ? 'Comparing...' : 'Compare Pages'}
          </Button>
        </div>
        {error && (
          <p className="text-sm text-danger-text text-center">{error}</p>
        )}
      </form>
    </Card>
  );
}
