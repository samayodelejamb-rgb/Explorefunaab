import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";

export function InfoPageShell({ eyebrow, title, subtitle, updated, children }) {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <header className="sticky top-0 z-20 border-b border-line/80 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark size="sm" />
            <span className="font-display text-sm font-semibold text-ink">Explore FUNAAB</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-12">
        <div className="card p-6 sm:p-8">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="font-display mt-1 text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">{subtitle}</p>
          {updated && (
            <p className="mt-3 text-xs text-ink-faint">Last updated: {updated}</p>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-5">{children}</div>
      </main>

      <footer className="border-t border-line/80 bg-surface px-4 py-6 text-xs text-ink-faint sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-3 sm:flex-row">
          <p>Explore FUNAAB · Independent student platform for FUNAAB</p>
          <nav className="flex flex-wrap items-center gap-4 text-ink-soft">
            <Link href="/timetable-guide" className="transition hover:text-brand-700">Timetables</Link>
            <Link href="/campus-guide" className="transition hover:text-brand-700">Campus Guide</Link>
            <Link href="/campus-market" className="transition hover:text-brand-700">Vendors</Link>
            <Link href="/privacy" className="transition hover:text-brand-700">Privacy</Link>
            <Link href="/terms" className="transition hover:text-brand-700">Terms</Link>
            <Link href="/contact" className="transition hover:text-brand-700">Support</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
