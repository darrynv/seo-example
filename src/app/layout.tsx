import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import "./globals.css";

export const metadata: Metadata = {
  title: "IndexPilot - SEO Intelligence Platform",
  description: "Navigate every page to better rankings with automated SEO audits, competitor comparisons, and AI action plans.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <div className="min-h-screen px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
          <div className="frame-shell mx-auto w-full max-w-[1260px]">
            <header className="px-4 pb-2 pt-5 sm:px-8 sm:pt-7">
              <div className="nav-chip flex items-center justify-between gap-4 rounded-2xl px-4 py-3.5 sm:px-5">
                <Link href="/" className="flex items-center gap-3 text-foreground">
                  <Image
                    src="/indexpilot-logo.svg"
                    alt="IndexPilot logo"
                    width={34}
                    height={34}
                    className="rounded-lg"
                    priority
                  />
                  <span className="leading-tight">
                    <span className="brand-mark block text-[0.6rem] text-muted">SEO Intelligence</span>
                    <span className="block text-lg font-semibold tracking-tight">IndexPilot</span>
                  </span>
                </Link>

                <nav className="hidden items-center gap-2 md:flex">
                  <Link
                    href="/"
                    className="rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted transition-colors hover:text-foreground"
                  >
                    Audit
                  </Link>
                  <Link
                    href="/compare"
                    className="rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-muted transition-colors hover:text-foreground"
                  >
                    Compare
                  </Link>
                </nav>

                <div className="flex items-center gap-3">
                  <span className="hidden text-xs text-muted sm:inline">Technical SEO cockpit</span>
                  <Link
                    href="/compare"
                    className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-white transition-colors hover:bg-accent-hover"
                  >
                    Start Compare
                    <span className="pill-dot" />
                  </Link>
                </div>
              </div>
            </header>

            <main className="px-4 pb-8 pt-5 sm:px-8 sm:pb-12 sm:pt-8">
              <div className="mx-auto w-full max-w-[1120px] animate-fade-in-up">
                {children}
              </div>
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
