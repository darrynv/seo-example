'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Button from './ui/Button';

export default function UrlInputForm() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function validateClientSide(value: string): string | null {
    if (!value.trim()) return 'Please enter a URL';
    try {
      const parsed = new URL(value.trim().startsWith('http') ? value.trim() : `https://${value.trim()}`);
      if (!['http:', 'https:'].includes(parsed.protocol)) return 'Only HTTP/HTTPS URLs are supported';
    } catch {
      return 'Please enter a valid URL';
    }
    return null;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    let normalizedUrl = url.trim();
    if (!normalizedUrl.startsWith('http')) {
      normalizedUrl = `https://${normalizedUrl}`;
    }

    const clientError = validateClientSide(normalizedUrl);
    if (clientError) {
      setError(clientError);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: normalizedUrl }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Analysis failed');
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
    <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto">
      <div className="flex items-center gap-0 rounded-xl border border-border bg-card shadow-sm focus-within:ring-2 focus-within:ring-accent/30 focus-within:border-accent transition-all duration-200">
        <div className="flex items-center pl-4 text-muted">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M2 12h20" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
        </div>
        <input
          type="text"
          placeholder="Enter a URL to analyze (e.g., example.com)"
          value={url}
          onChange={(e) => { setUrl(e.target.value); setError(null); }}
          disabled={loading}
          aria-label="URL to analyze"
          className="flex-1 px-3 py-3 bg-transparent text-foreground placeholder:text-muted focus:outline-none text-sm"
        />
        <div className="pr-1.5">
          <Button type="submit" loading={loading} size="md" className="rounded-xl">
            {loading ? 'Analyzing...' : 'Analyze'}
          </Button>
        </div>
      </div>
      {error && (
        <p className="mt-2 text-sm text-danger-text">{error}</p>
      )}
    </form>
  );
}
