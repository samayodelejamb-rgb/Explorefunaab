import Link from "next/link";
import { GraduationCap, CalendarDays, ShoppingBag, Compass, Users, ArrowUpRight } from "lucide-react";
import { routeEnabled } from "@/lib/features";

const ICONS = {
  Academics: GraduationCap,
  Events: CalendarDays,
  Marketplace: ShoppingBag,
  Explore: Compass,
  Communities: Users,
};

const TONE_CLASSES = {
  brand: "from-brand-50 to-brand-100 text-brand-700",
  amber: "from-amber-50 to-[#F1DCB6] text-[#8A5A1E]",
  violet: "from-violet-50 to-[#DDD3F6] text-[#5B45B0]",
  rose: "from-rose-50 to-[#F4CADB] text-[#A63F70]",
};

export function QuickActionsGrid({ actions: allActions }) {
  const actions = allActions.filter((a) => routeEnabled(a.href));
  return (
    <div className={`rise rise-1 grid grid-cols-2 gap-3 sm:grid-cols-3 ${actions.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-5"}`}>
      {actions.map((action) => {
        const Icon = ICONS[action.label];
        return (
          <Link
            key={action.id}
            href={action.href}
            className="card card-lift group relative flex flex-col items-start gap-3 p-4"
          >
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${TONE_CLASSES[action.tone]} transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3`}
            >
              <Icon className="h-5 w-5" strokeWidth={1.85} />
            </span>
            <span>
              <span className="block text-sm font-semibold text-ink">{action.label}</span>
              <span className="mt-0.5 block text-xs leading-snug text-ink-faint">{action.blurb}</span>
            </span>
            <ArrowUpRight className="absolute right-3.5 top-3.5 h-4 w-4 text-ink-faint opacity-0 transition group-hover:opacity-100" />
          </Link>
        );
      })}
    </div>
  );
}
