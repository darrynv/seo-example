import CompareForm from '@/components/CompareForm';
import RecentComparisons from '@/components/RecentComparisons';

export default function ComparePage() {
  return (
    <div className="space-y-12">
      <section className="text-center py-16 bg-gradient-to-b from-accent/5 via-transparent to-transparent -mx-4 px-4">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
          Compare <span className="text-accent">Pages</span>
        </h1>
        <p className="text-muted mb-8 max-w-2xl mx-auto leading-relaxed">
          Compare your page against a competitor side-by-side. See exactly where you win, lose, and how to improve.
        </p>
        <CompareForm />
      </section>
      <RecentComparisons />
    </div>
  );
}
