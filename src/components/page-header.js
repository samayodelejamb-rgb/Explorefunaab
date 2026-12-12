// Title block at the top of every signed-in page. `eyebrow` is an optional
// small label above the title; children render on the right (actions, tabs).
export function PageHeader({ title, subtitle, eyebrow, children }) {
  return (
    <div className="relative overflow-hidden border-b border-line bg-gradient-to-r from-surface via-surface to-brand-50/70">
      {/* quiet concentric rings: a nod to contour maps of farmland, adds depth without noise */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full border border-brand-200/70" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-16 h-48 w-48 rounded-full border border-brand-200/50" />
      <div aria-hidden="true" className="pointer-events-none absolute right-10 top-4 h-24 w-24 rounded-full border border-brand-200/40" />

      <div className="relative flex flex-col gap-4 px-4 py-6 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between lg:px-6">
        <div className="min-w-0 flex-1">
          {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
          <h1 className="font-display text-[1.75rem] font-semibold leading-tight text-ink sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">{subtitle}</p>}
        </div>
        {children && <div className="w-full min-w-0 sm:w-auto sm:shrink-0">{children}</div>}
      </div>
    </div>
  );
}
