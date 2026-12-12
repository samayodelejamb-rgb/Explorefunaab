import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function SectionHeader({ id, icon: Icon, iconClassName, title, subtitle, viewAllHref, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {Icon && (
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-line/60 ${
              iconClassName ?? "bg-gradient-to-br from-brand-50 to-brand-100 text-brand-600"
            }`}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
          </span>
        )}
        <div>
          <h2 id={id} className="font-display text-[1.05rem] font-semibold leading-tight text-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[13px] leading-snug text-ink-soft">{subtitle}</p>}
        </div>
      </div>

      {action ??
        (viewAllHref && (
          <Link
            href={viewAllHref}
            className="group flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
    </div>
  );
}
