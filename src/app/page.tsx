import Link from 'next/link';
import UrlInputForm from '@/components/UrlInputForm';
import RecentAudits from '@/components/RecentAudits';

export default function HomePage() {
  return (
    <div className="space-y-12">
      <section className="text-center py-16 bg-gradient-to-b from-accent/5 via-transparent to-transparent -mx-4 px-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-card text-xs font-medium text-muted mb-6">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
          </span>
          Free &amp; open-source SEO analysis
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
          Analyze Your<br />
          <span className="text-accent">SEO Health</span>
        </h1>
        <p className="text-muted mb-8 max-w-2xl mx-auto leading-relaxed">
          Enter any URL to get a comprehensive SEO analysis with scores, issues, and actionable recommendations.
        </p>
        <UrlInputForm />
        <div className="mt-6 flex items-center justify-center gap-4 text-sm text-muted">
          <Link
            href="/compare"
            className="text-accent hover:underline"
          >
            Compare two pages &rarr;
          </Link>
          <span className="text-border">|</span>
          <span>Results in &lt;5 seconds</span>
        </div>
        <div className="mt-8 flex items-center justify-center gap-6 text-xs text-muted">
          <span>6 Analysis Categories</span>
          <span className="text-border">&middot;</span>
          <span>50+ SEO Checks</span>
          <span className="text-border">&middot;</span>
          <span>&lt;5s Average</span>
        </div>
      </section>
      <RecentAudits />
    </div>
  );
}
