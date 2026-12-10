import Link from "next/link";
import { InfoPageShell } from "@/components/info-page-shell";

export const metadata = {
  title: "Privacy Policy",
  description: "How Explore FUNAAB handles student account details, campus timetables, backups, and device storage.",
  alternates: {
    canonical: "/privacy",
  },
};

const SECTIONS = [
  {
    title: "1. What information we collect",
    items: [
      "Account & academic profile: your full name, email address, FUNAAB college, department, and level so your timetable, courses, and updates are matched accurately.",
      "Optional student or merchant info: phone number, matric number, or vendor storefront details you explicitly choose to add in your profile or merchant application.",
      "AI Guide conversations: messages typed into FUNAAB AI stay scoped to your session to help answer campus navigation, timetable, material, event, and marketplace questions.",
    ],
  },
  {
    title: "2. How your information is used",
    items: [
      "To authenticate your account securely and remember your department/level across sessions.",
      "To personalize My Schedule with the relevant TIMTEC course timetable for your department and level.",
      "To review verified merchant storefronts and College President applications submitted through the platform.",
      "Explore FUNAAB never sells student data or runs third-party ad tracking.",
    ],
  },
  {
    title: "3. Security, backups, and local device storage",
    items: [
      "Traffic between your browser/mobile app and Explore FUNAAB is encrypted over HTTPS.",
      "Account profiles are backed up automatically to protect student data during database maintenance or upgrades.",
      "When you install Explore FUNAAB as an app or use offline mode, your device stores lightweight cached pages and preferences (such as theme mode and install prompt dismissals) locally in your browser storage.",
    ],
  },
  {
    title: "4. Updating or deleting your data",
    items: [
      "You can update your name, college, department, level, and optional contact details anytime from your Profile page.",
      "To request full account deletion or report a privacy concern, reach out via our Contact & Support page.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <InfoPageShell
      eyebrow="Trust & privacy"
      title="Privacy Policy"
      subtitle="Clear, straightforward answers on what student information Explore FUNAAB collects, how it helps you on campus, and how you stay in control."
      updated="December 2026"
    >
      {SECTIONS.map((section) => (
        <section key={section.title} className="card p-6">
          <h2 className="font-display text-base font-semibold text-ink">{section.title}</h2>
          <ul className="mt-3 flex flex-col gap-2.5 text-sm leading-relaxed text-ink-soft">
            {section.items.map((item) => (
              <li key={item} className="flex gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <p className="text-sm text-ink-soft">Need to review or remove your account data?</p>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/profile"
            className="rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
          >
            Open Profile Settings
          </Link>
          <Link
            href="/contact"
            className="rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
          >
            Contact Support
          </Link>
        </div>
      </div>
    </InfoPageShell>
  );
}
