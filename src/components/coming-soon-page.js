import { AppShell } from "@/components/app-shell";

export function ComingSoonPage({ title, blurb }) {
  return (
    <AppShell>
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 px-6 text-center">
        <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          Coming soon
        </span>
        <h1 className="font-display text-2xl font-semibold text-ink">{title}</h1>
        <p className="max-w-sm text-sm text-ink-soft">{blurb}</p>
      </div>
    </AppShell>
  );
}
