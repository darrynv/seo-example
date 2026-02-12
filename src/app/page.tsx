import Link from 'next/link';
import UrlInputForm from '@/components/UrlInputForm';
import RecentAudits from '@/components/RecentAudits';

export default function HomePage() {
  return (
    <div className="space-y-8 sm:space-y-10">
      <section className="panel-shell relative overflow-hidden px-6 py-8 sm:px-10 sm:py-11">
        <div className="pointer-events-none absolute -left-24 -top-24 h-56 w-56 rounded-full bg-success/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-64 w-64 rounded-full bg-accent/18 blur-3xl" />

        <div className="relative grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-start">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/90 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
              <span className="pill-dot" />
              Free SEO Control Tower
            </div>

            <h1 className="max-w-3xl text-4xl font-semibold leading-[1.02] tracking-tight text-foreground sm:text-6xl">
              How would you like your
              <span className="text-accent"> search visibility?</span>
            </h1>

            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              IndexPilot audits technical and on-page SEO, compares competitor pages, and turns crawl data into focused actions your team can execute immediately.
            </p>

            <div className="mt-7">
              <UrlInputForm />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-muted sm:text-sm">
              <Link href="/compare" className="rounded-full border border-border/80 px-4 py-1.5 text-accent transition-colors hover:border-accent/40 hover:text-accent-hover">
                Compare two pages
              </Link>
              <span className="rounded-full border border-border/65 px-3 py-1.5">50+ checks</span>
              <span className="rounded-full border border-border/65 px-3 py-1.5">&lt;5s average runtime</span>
            </div>
          </div>

          <aside className="panel-shell p-5 sm:p-6">
            <h2 className="text-sm font-semibold uppercase tracking-[0.08em] text-muted">Why teams switch</h2>
            <p className="mt-3 text-sm leading-relaxed text-foreground">
              Stop guessing which SEO issues matter. IndexPilot prioritizes impact, spots technical regressions fast, and gives clear remediation paths.
            </p>
            <div className="mt-5 space-y-2">
              <div className="rounded-xl border border-border/80 bg-card/80 px-4 py-3 text-sm font-medium text-foreground">
                Crawl diagnostics with response and metadata checks
              </div>
              <div className="rounded-xl border border-border/80 bg-card/80 px-4 py-3 text-sm font-medium text-foreground">
                Side-by-side competitor gap scoring
              </div>
              <div className="rounded-xl border border-border/80 bg-card/80 px-4 py-3 text-sm font-medium text-foreground">
                Gemini-powered action plans and risk callouts
              </div>
            </div>
          </aside>
        </div>

        <div className="relative mt-8 flex flex-wrap items-center gap-4 border-t border-border/70 pt-5 text-xs font-medium uppercase tracking-[0.08em] text-muted">
          <span className="text-foreground/80">Trusted Workflow</span>
          <span>Technical</span>
          <span>Content</span>
          <span>Links</span>
          <span>Metadata</span>
          <span>Competitive Benchmarks</span>
        </div>
      </section>

      <RecentAudits />
    </div>
  );
}
