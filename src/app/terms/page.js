import Link from "next/link";
import { InfoPageShell } from "@/components/info-page-shell";

export const metadata = {
  title: "Terms of Use",
  description: "Guidelines for students, College Presidents, and campus businesses using Explore FUNAAB.",
  alternates: {
    canonical: "/terms",
  },
};

const SECTIONS = [
  {
    title: "1. Independent campus platform",
    body: "Explore FUNAAB is an independent student companion built to make campus life easier at the Federal University of Agriculture, Abeokuta (FUNAAB). While TIMTEC lecture timetables and campus locations are carefully organized for convenience, students should always confirm sudden timetable changes or exam notices against official college, departmental, or TIMTEC announcements.",
  },
  {
    title: "2. Student accounts & responsible use",
    body: "Use accurate personal and academic details when creating your account, keep your password private, and do not impersonate another student, College President, staff member, or campus business. Accounts used for spam, scraping abuse, or misleading uploads may be restricted.",
  },
  {
    title: "3. Campus marketplace & local vendors",
    body: "Marketplace listings connect FUNAAB students with nearby campus and student businesses. Explore FUNAAB helps showcase stores, products, and operating hours, while purchases, deliveries, and pricing agreements happen directly between buyers and vendors. Always inspect items and verify vendor contact details before sending payment.",
  },
  {
    title: "4. College Presidents & academic uploads",
    body: "Verified College Presidents help maintain timely timetable updates and relevant course materials for their colleges. Uploaded links and study notes must remain legitimate, helpful to students, and free of harmful files.",
  },
];

export default function TermsPage() {
  return (
    <InfoPageShell
      eyebrow="Campus guidelines"
      title="Terms of Use"
      subtitle="Simple ground rules to keep Explore FUNAAB accurate, respectful, and safe for students, merchants, and College Presidents."
      updated="December 2026"
    >
      {SECTIONS.map((section) => (
        <section key={section.title} className="card p-6">
          <h2 className="font-display text-base font-semibold text-ink">{section.title}</h2>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">{section.body}</p>
        </section>
      ))}

      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <p className="text-sm text-ink-soft">Have a question about a listing, timetable entry, or policy?</p>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/privacy"
            className="rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
          >
            Read Privacy Policy
          </Link>
          <Link
            href="/contact"
            className="rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
          >
            Contact &amp; Support
          </Link>
        </div>
      </div>
    </InfoPageShell>
  );
}
