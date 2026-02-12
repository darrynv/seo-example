import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Charlie - SEO Analysis Platform",
  description: "Analyze any webpage for SEO health with comprehensive scoring and actionable recommendations",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <header className="border-b border-border shadow-sm">
          <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
            <Link href="/" className="text-xl font-bold text-accent">
              Charlie
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/compare" className="text-sm text-muted hover:text-foreground transition-colors">
                Compare
              </Link>
              <span className="text-xs text-muted">SEO Analysis Platform</span>
            </div>
          </div>
        </header>
        <main className="max-w-6xl mx-auto px-4 py-8">
          <div className="animate-fade-in-up">
            {children}
          </div>
        </main>
      </body>
    </html>
  );
}
