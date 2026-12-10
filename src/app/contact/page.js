import Link from "next/link";
import { ArrowUpRight, Bug, Crown, MessageSquare, Store } from "lucide-react";
import { InfoPageShell } from "@/components/info-page-shell";

export const metadata = {
  title: "Contact & Support",
  description: "Report timetable or map issues, request account support, or apply as a FUNAAB business or College President.",
  alternates: {
    canonical: "/contact",
  },
};

const SUPPORT_CHANNELS = [
  {
    icon: Bug,
    title: "Report a bug, missing hall, or timetable fix",
    description:
      "Spotted a wrong venue, missing course code, or account issue? Open a quick issue directly so we can investigate and push a fix fast.",
    href: "https://github.com/samayodelejamb-rgb/Explorefunaab/issues/new",
    label: "Report an issue on GitHub",
    external: true,
  },
  {
    icon: Store,
    title: "Apply as a campus merchant",
    description:
      "Own a restaurant, gadget shop, fashion store, or student service around FUNAAB? Apply for a verified storefront and product catalog.",
    href: "/business/apply",
    label: "Open merchant application",
  },
  {
    icon: Crown,
    title: "College President timetable onboarding",
    description:
      "Representing COLPHYS, COLBIOS, COLPLANT, COLANIM, COLENG, COLAMRUD, COLERM, COLVET, COLFHEC, or COLMAS? Request president access to keep college timetables current.",
    href: "/college-president/apply",
    label: "Apply as College President",
  },
  {
    icon: MessageSquare,
    title: "Need instant lecture hall directions?",
    description:
      "Ask FUNAAB AI for quick directions between campus halls, bus stops, courses, events, or nearby stores anytime.",
    href: "/assistant",
    label: "Ask FUNAAB AI",
  },
];

export default function ContactPage() {
  return (
    <InfoPageShell
      eyebrow="Help & onboarding"
      title="Contact & Support"
      subtitle="Reach the team behind Explore FUNAAB to report timetable or map fixes, request account/data help, or onboard your business or college."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {SUPPORT_CHANNELS.map(({ icon: Icon, title, description, href, label, external }) => (
          <section key={title} className="card flex flex-col justify-between gap-4 p-6">
            <div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-200/70 bg-brand-50 text-brand-600">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="font-display mt-3.5 text-base font-semibold text-ink">{title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{description}</p>
            </div>

            {external ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
              >
                {label}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : (
              <Link
                href={href}
                className="inline-flex w-fit items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
              >
                {label}
              </Link>
            )}
          </section>
        ))}
      </div>
    </InfoPageShell>
  );
}
