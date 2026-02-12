import CompareForm from '@/components/CompareForm';
import RecentComparisons from '@/components/RecentComparisons';

export default function ComparePage() {
  return (
    <div className="space-y-8 sm:space-y-10">
      <section className="panel-shell relative overflow-hidden px-6 py-8 sm:px-10 sm:py-11">
        <div className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-warning/18 blur-3xl" />
        <div className="pointer-events-none absolute -left-14 bottom-0 h-60 w-60 rounded-full bg-accent/16 blur-3xl" />

        <div className="relative grid gap-7 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/90 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-muted">
              <span className="pill-dot" />
              Competitive Intelligence
            </div>
            <h1 className="max-w-3xl text-4xl font-semibold leading-[1.04] tracking-tight text-foreground sm:text-6xl">
              Compare
              <span className="text-accent"> page performance</span>
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              Benchmark your page against any competitor URL to expose wins, losses, and quick opportunities you can implement this sprint.
            </p>
          </div>

          <aside className="panel-shell p-5 sm:p-6">
            <h2 className="text-sm font-semibold uppercase tracking-[0.08em] text-muted">What you get</h2>
            <ul className="mt-4 space-y-3 text-sm text-foreground">
              <li className="rounded-xl border border-border/75 bg-card/80 px-4 py-3">Category-level score differentials</li>
              <li className="rounded-xl border border-border/75 bg-card/80 px-4 py-3">Win/loss issue breakdown</li>
              <li className="rounded-xl border border-border/75 bg-card/80 px-4 py-3">Gemini competitive action plan</li>
            </ul>
          </aside>
        </div>

        <div className="relative mt-7">
          <CompareForm />
        </div>

        <div className="relative mt-7 flex flex-wrap items-center gap-3 border-t border-border/70 pt-5 text-xs font-medium uppercase tracking-[0.08em] text-muted">
          <span className="rounded-full border border-border/70 px-3 py-1.5">URL vs URL</span>
          <span className="rounded-full border border-border/70 px-3 py-1.5">No setup required</span>
          <span className="rounded-full border border-border/70 px-3 py-1.5">Actionable output</span>
        </div>
      </section>

      <RecentComparisons />
    </div>
  );
}
