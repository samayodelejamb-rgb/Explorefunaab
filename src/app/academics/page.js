"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, MapPin, BookOpen, ClipboardList, AlertCircle, BadgeCheck, FolderOpen, ShieldQuestion, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { SectionHeader } from "@/components/home/section-header";
import { apiRequest, unwrapList } from "@/lib/api";
import { mapApiAnnouncement } from "@/lib/media-utils";
import { materialMatchesScope } from "@/lib/academics-utils";
import { useAdminStore } from "@/lib/admin-store";
import { useMyAcademics } from "@/lib/use-my-academics";

const BAR_COLORS = ["bg-brand-500", "bg-accent-500", "bg-violet-600"];

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export default function AcademicsPage() {
  const [day, setDay] = useState("Monday");
  const [notices, setNotices] = useState([]);
  const [loadingNotices, setLoadingNotices] = useState(true);
  const { courseMaterials } = useAdminStore();
  const {
    college: studentCollege,
    department: studentDepartment,
    level: studentLevel,
    loadingAcademics,
    publishedUpdate,
    hasPublishedCourses,
    weeklyTimetable,
    registeredCourses,
  } = useMyAcademics();

  useEffect(() => {
    let active = true;
    apiRequest("/announcements/?page_size=8", { auth: false }).then((res) => {
      if (!active) return;
      if (res.ok) setNotices(unwrapList(res.data).map(mapApiAnnouncement));
      setLoadingNotices(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const myCodes = registeredCourses.map((c) => c.code);
  const myMaterialsCount = courseMaterials.filter((m) =>
    materialMatchesScope(m, {
      college: studentCollege,
      department: studentDepartment,
      level: studentLevel,
      registeredCourseCodes: myCodes,
    })
  ).length;

  const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const dayClasses = weeklyTimetable.filter((c) => c.day === day);

  return (
    <AppShell>
      <PageHeader eyebrow="Your semester" title="Academics" subtitle="Your timetable, courses, deadlines, and notices" />

      <div className="grid gap-8 p-4 lg:grid-cols-[1fr_320px] lg:gap-6 lg:p-6">
        <div className="flex flex-col gap-8 lg:gap-6">
          {hasPublishedCourses && (
            <div className="flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-2.5 text-xs text-brand-700">
              <BadgeCheck className="h-4 w-4 shrink-0" />
              {publishedUpdate.author
                ? `Published by ${publishedUpdate.author} (College President) · ${publishedUpdate.semesterLabel}`
                : `Published by Admin · ${publishedUpdate.semesterLabel}`}
            </div>
          )}

          <section className="card p-5">
            <SectionHeader icon={Clock} title="Timetable" />

            <div role="tablist" className="mb-5 grid grid-cols-5 gap-1 rounded-2xl border border-line bg-bg p-1">
              {DAYS.map((d) => (
                <button
                  key={d}
                  role="tab"
                  aria-selected={day === d}
                  onClick={() => setDay(d)}
                  className={`relative rounded-xl px-1 py-2 text-xs font-semibold transition sm:text-[13px] ${
                    day === d
                      ? "bg-surface text-brand-700 shadow-sm ring-1 ring-brand-200"
                      : "text-ink-faint hover:text-ink-soft"
                  }`}
                >
                  <span className="sm:hidden">{d.slice(0, 3)}</span>
                  <span className="hidden sm:inline">{d}</span>
                  {d === todayName && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-accent-500" title="Today" />}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-3">
              {dayClasses.map((c, i) => (
                <div key={c.id} className="flex items-stretch gap-3 rounded-2xl border border-line bg-bg/75 p-3.5 transition hover:border-brand-300/60">
                  <span className={`w-1 shrink-0 rounded-full ${BAR_COLORS[i % BAR_COLORS.length]}`} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
                      <Clock className="h-3.5 w-3.5 text-ink-faint" /> {c.time}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-ink">{c.course}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-faint">
                      <MapPin className="h-3 w-3" /> {c.venue}
                    </p>
                  </div>
                </div>
              ))}

              {dayClasses.length === 0 && (
                <p className="rounded-2xl border border-dashed border-line py-8 text-center text-sm text-ink-faint">
                  {loadingAcademics ? "Loading timetable…" : `No classes on ${day}.`}
                </p>
              )}
            </div>
          </section>

          <section className="card p-5">
            <SectionHeader icon={BookOpen} title="Registered Courses" subtitle={`${registeredCourses.length} courses this semester`} />

            <div className="flex flex-col divide-y divide-line">
              {registeredCourses.map((c) => (
                <div key={c.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="shrink-0 rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-bold tracking-wide text-brand-700">
                    {c.code}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">{c.title}</p>
                    <p className="text-xs text-ink-faint">{c.lecturer}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-bg px-2.5 py-1 text-xs font-semibold text-ink-soft ring-1 ring-line">
                    {c.units} units
                  </span>
                </div>
              ))}

              {registeredCourses.length === 0 && (
                <p className="py-6 text-center text-sm text-ink-faint">
                  {loadingAcademics
                    ? "Loading your courses…"
                    : studentDepartment && studentLevel
                      ? `Nothing published yet for ${studentLevel} · ${studentDepartment}.`
                      : "Update your college, department, and level in your profile to see matching courses."}
                </p>
              )}
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-8 lg:gap-6">
          <Link
            href="/academics/materials"
            className="card card-lift group flex items-center gap-3 p-4"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <FolderOpen className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-ink">Course materials</span>
              <span className="block text-xs text-ink-faint">
                {myMaterialsCount > 0
                  ? `${myMaterialsCount} files for your courses: notes, slides, past questions`
                  : "Notes, slides and past questions, per course"}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-ink-faint transition group-hover:text-brand-600" />
          </Link>

          <div className="card p-4">
            <SectionHeader icon={ClipboardList} title="Deadlines" />
            <p className="py-4 text-center text-xs text-ink-faint">No upcoming deadlines posted yet.</p>
          </div>

          <div className="card p-4">
            <SectionHeader icon={AlertCircle} title="Notices" />
            {loadingNotices && notices.length === 0 ? (
              <p className="py-4 text-center text-xs text-ink-faint">Loading notices…</p>
            ) : notices.length === 0 ? (
              <p className="py-4 text-center text-xs text-ink-faint">No announcements yet.</p>
            ) : (
              <div className="flex flex-col divide-y divide-line">
                {notices.map((n) => (
                  <div key={n.id} className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {n.tag && (
                        <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                          {n.tag}
                        </span>
                      )}
                      <span className="text-[11px] text-ink-faint">{n.postedAt}</span>
                    </div>
                    <p className="text-sm font-medium text-ink">{n.title}</p>
                    {n.body && <p className="text-xs text-ink-soft">{n.body}</p>}
                    <p
                      className={`flex items-center gap-1 text-xs ${
                        n.verified ? "text-brand-700" : "text-ink-faint"
                      }`}
                    >
                      {n.verified ? (
                        <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <ShieldQuestion className="h-3.5 w-3.5 shrink-0" />
                      )}
                      {n.source}
                      {n.verified ? " · Verified" : " · Not yet verified"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
