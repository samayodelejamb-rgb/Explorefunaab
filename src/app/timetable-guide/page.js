import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { InfoPageShell } from "@/components/info-page-shell";
import { colleges, levels } from "@/lib/mock-data";

export const metadata = {
  title: "FUNAAB TIMTEC Timetable Guide by College & Level",
  description:
    "View how Explore FUNAAB organizes TIMTEC lecture timetables across all 11 FUNAAB colleges (COLPHYS, COLBIOS, COLENG, COLCOMPS, COLAMRUD, COLANIM, COLPLANT, COLERM, COLVET, COLFHEC, COLENDS) from 100L to 600L.",
  alternates: {
    canonical: "/timetable-guide",
  },
};

export default function TimetableGuidePage() {
  return (
    <InfoPageShell
      eyebrow="TIMTEC academic schedule"
      title="FUNAAB Lecture Timetables by College & Department"
      subtitle={`TIMTEC lecture timetables organized automatically across all ${colleges.length} FUNAAB colleges and levels (${levels.join(", ")}) inside My Schedule.`}
    >
      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <p className="text-sm text-ink-soft">
          Create your student profile once with your college, department, and level — Explore FUNAAB filters your weekly TIMTEC timetable automatically.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/academics"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
          >
            <GraduationCap className="h-3.5 w-3.5" />
            Open My Schedule
          </Link>
          <Link
            href="/college-president/apply"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
          >
            College President Application
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {colleges.map((c) => (
          <section key={c.id} className="card p-5">
            <p className="eyebrow">{c.id}</p>
            <h2 className="font-display mt-1 text-base font-semibold text-ink">{c.name}</h2>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {c.departments.map((dept) => (
                <li
                  key={dept}
                  className="rounded-full border border-line bg-bg px-2.5 py-1 text-xs text-ink-soft"
                >
                  {dept}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </InfoPageShell>
  );
}
