"use client";

import { useEffect } from "react";
import Link from "next/link";
import { CalendarClock, FolderUp, BookOpen, Globe, ArrowRight, FileText } from "lucide-react";
import { CPShell } from "@/components/college-president/cp-shell";
import { PageHeader } from "@/components/page-header";
import { SectionHeader } from "@/components/home/section-header";
import { useAuth } from "@/lib/auth-context";
import { useAdminStore } from "@/lib/admin-store";
import { colleges } from "@/lib/mock-data";
import { plural } from "@/lib/plural";

export default function CollegePresidentDashboard() {
  const { session } = useAuth();
  const { timetableUpdates, courseMaterials, ensureTimetablesLoaded, ensureMaterialsLoaded } = useAdminStore();

  useEffect(() => {
    ensureTimetablesLoaded();
    ensureMaterialsLoaded();
  }, [ensureTimetablesLoaded, ensureMaterialsLoaded]);

  const collegeId = session?.college ?? "";
  const collegeName = colleges.find((c) => c.id === collegeId)?.name ?? collegeId;

  const collegeUpdates = timetableUpdates.filter((u) => u.college === collegeId);
  const activeUpdate = collegeUpdates[0];

  const collegeMaterials = courseMaterials.filter(
    (m) => m.college === collegeId || m.uploadedBy === session?.name
  );

  return (
    <CPShell>
      <PageHeader
        eyebrow="College President"
        title={`Welcome, ${session?.name?.split(" ")[0] ?? "President"}`}
        subtitle={`${collegeName} · Direct academic publishing for your college`}
      />

      <div className="flex flex-col gap-6 p-4 lg:p-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-xs text-ink-faint">Timetable packages</p>
            <p className="mt-1 text-xl font-semibold text-ink">{collegeUpdates.length}</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-xs text-ink-faint">Live courses</p>
            <p className="mt-1 text-xl font-semibold text-ink">{activeUpdate?.courses.length ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-xs text-ink-faint">Timetable slots</p>
            <p className="mt-1 text-xl font-semibold text-ink">{activeUpdate?.timetable.length ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-xs text-ink-faint">Course materials</p>
            <p className="mt-1 text-xl font-semibold text-ink">{collegeMaterials.length}</p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Link
            href="/college-president/timetables"
            className="card card-lift group flex items-start gap-4 p-5"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <CalendarClock className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-base font-semibold text-ink">Upload Timetable &amp; Courses</h2>
              <p className="mt-1 text-sm text-ink-soft">
                Publish semester courses and lecture schedules directly to students in {collegeId}.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 group-hover:underline">
                Open timetable publisher <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>

          <Link
            href="/college-president/materials"
            className="card card-lift group flex items-start gap-4 p-5"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <FolderUp className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-base font-semibold text-ink">Upload Course Materials</h2>
              <p className="mt-1 text-sm text-ink-soft">
                Share verified lecture notes, slides, and past questions directly with your students.
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 group-hover:underline">
                Upload materials <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="card p-5">
            <SectionHeader
              icon={Globe}
              title={`Active Timetable (${collegeId})`}
              viewAllHref="/college-president/timetables"
            />
            {activeUpdate ? (
              <div className="mt-2 flex flex-col gap-2">
                <p className="text-sm font-semibold text-ink">{activeUpdate.semesterLabel}</p>
                <p className="text-xs text-ink-faint">
                  {plural(activeUpdate.courses.length, "course")} · {plural(activeUpdate.timetable.length, "slot")} ·{" "}
                  {activeUpdate.author ? `Published by ${activeUpdate.author}` : "Published by Admin"} ({activeUpdate.publishedAt})
                </p>
                {activeUpdate.note && <p className="text-sm text-ink-soft">{activeUpdate.note}</p>}
              </div>
            ) : (
              <p className="py-4 text-sm text-ink-faint">
                No timetable package has been published for {collegeId} yet.
              </p>
            )}
          </section>

          <section className="card p-5">
            <SectionHeader
              icon={BookOpen}
              title="Recent Materials Uploaded"
              viewAllHref="/college-president/materials"
            />
            {collegeMaterials.length > 0 ? (
              <div className="mt-2 flex flex-col divide-y divide-line">
                {collegeMaterials.slice(0, 4).map((m) => (
                  <div key={m.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-bg text-brand-600">
                      <FileText className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{m.title}</p>
                      <p className="text-xs text-ink-faint">
                        {m.courseCode} · {m.kind} · {m.format} {m.size}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-sm text-ink-faint">
                No course materials uploaded for {collegeId} yet.
              </p>
            )}
          </section>
        </div>
      </div>
    </CPShell>
  );
}
