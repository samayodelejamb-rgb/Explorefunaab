"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Clock,
  MapPin,
  BookOpen,
  AlertCircle,
  BadgeCheck,
  FolderOpen,
  ShieldQuestion,
  ChevronRight,
  Compass,
  Trophy,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { SectionHeader } from "@/components/home/section-header";
import { fetchWithSWR, unwrapList } from "@/lib/api";
import { mapApiAnnouncement } from "@/lib/media-utils";
import {
  formatScopeLabel,
  materialMatchesScope,
  sortSlotsChronologically,
} from "@/lib/academics-utils";
import { useAdminStore } from "@/lib/admin-store";
import { useMyAcademics } from "@/lib/use-my-academics";
import { getHallDirectionsUrl } from "@/lib/funaab-navigation";

const BAR_COLORS = ["bg-brand-500", "bg-accent-500", "bg-violet-600"];

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

function formatVenueLine(venue, venueMeta) {
  const details = [
    venueMeta?.building && venueMeta.building.toUpperCase() !== String(venue || "").trim().toUpperCase()
      ? venueMeta.building
      : null,
    venueMeta?.floor || null,
    venueMeta?.capacity ? `${venueMeta.capacity} cap` : null,
  ].filter(Boolean);
  return details.length ? `${venue} · ${details.join(" · ")}` : venue;
}

export default function AcademicsPage() {
  const [activeTab, setActiveTab] = useState("schedule");
  const [day, setDay] = useState(() => {
    const weekday = new Date().toLocaleDateString("en-US", { weekday: "long" });
    return DAYS.includes(weekday) ? weekday : "Monday";
  });
  const [notices, setNotices] = useState([]);
  const [loadingNotices, setLoadingNotices] = useState(true);
  const { courseMaterials, ensureMaterialsLoaded } = useAdminStore();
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
    ensureMaterialsLoaded();
  }, [ensureMaterialsLoaded]);

  useEffect(() => {
    let active = true;
    fetchWithSWR("/announcements/?page_size=8", {
      ttlMs: 120_000,
      onData: (data) => {
        if (!active) return;
        setNotices(unwrapList(data).map(mapApiAnnouncement));
        setLoadingNotices(false);
      },
    }).then(() => {
      if (active) setLoadingNotices(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const myCodes = registeredCourses.map((c) => c.code);
  const courseTitleMap = new Map(registeredCourses.map((c) => [c.code, c.title]));
  const myMaterialsCount = courseMaterials.filter((m) =>
    materialMatchesScope(m, {
      college: studentCollege,
      department: studentDepartment,
      level: studentLevel,
      registeredCourseCodes: myCodes,
    })
  ).length;

  const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const dayClasses = sortSlotsChronologically(weeklyTimetable.filter((c) => c.day === day));
  const scopeLabel =
    studentDepartment || studentLevel ? formatScopeLabel(studentDepartment, studentLevel) : "";

  const semesterSubtitle = hasPublishedCourses
    ? publishedUpdate.author && publishedUpdate.authorRole === "College President"
      ? `${publishedUpdate.semesterLabel} · Updated by ${publishedUpdate.author}`
      : publishedUpdate.semesterLabel
    : "Class timetable, registered courses, and campus notices";

  return (
    <AppShell>
      <PageHeader
        eyebrow={scopeLabel || "Your semester"}
        title="Academics"
        subtitle={semesterSubtitle}
      />

      <div className="grid gap-6 p-4 lg:grid-cols-[1fr_300px] lg:p-6">
        <div className="flex flex-col gap-6">
          <section className="card p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <SectionHeader
                icon={activeTab === "schedule" ? Clock : BookOpen}
                title={activeTab === "schedule" ? "My Schedule" : "Registered Courses"}
              />
              <div className="inline-flex rounded-full border border-line bg-bg p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setActiveTab("schedule")}
                  className={`rounded-full px-3.5 py-1.5 transition ${
                    activeTab === "schedule"
                      ? "bg-surface text-brand-700 shadow-xs"
                      : "text-ink-faint hover:text-ink-soft"
                  }`}
                >
                  Timetable
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("courses")}
                  className={`rounded-full px-3.5 py-1.5 transition ${
                    activeTab === "courses"
                      ? "bg-surface text-brand-700 shadow-xs"
                      : "text-ink-faint hover:text-ink-soft"
                  }`}
                >
                  Courses ({registeredCourses.length})
                </button>
              </div>
            </div>

            {activeTab === "schedule" ? (
              <>
                <div role="tablist" className="mb-4 grid grid-cols-5 gap-1 rounded-2xl border border-line bg-bg p-1">
                  {DAYS.map((d) => (
                    <button
                      key={d}
                      type="button"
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

                {day === "Wednesday" && (
                  <p className="mb-3 flex items-center gap-1.5 px-1 text-xs text-amber-700">
                    <Trophy className="h-3.5 w-3.5 shrink-0" />
                    <span>2:00 PM – 6:00 PM is lecture-free for Wednesday Sports.</span>
                  </p>
                )}

                <div className="flex flex-col divide-y divide-line">
                  {dayClasses.map((c, i) => {
                    const title = courseTitleMap.get(c.course);
                    return (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                      >
                        <div className="flex min-w-0 flex-1 items-stretch gap-3">
                          <span className={`w-1 shrink-0 rounded-full ${BAR_COLORS[i % BAR_COLORS.length]}`} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                              <span className="text-sm font-semibold text-ink">{c.course}</span>
                              <span className="text-xs font-medium text-brand-700">{c.time}</span>
                            </div>
                            {title && (
                              <p className="mt-0.5 truncate text-xs text-ink-soft">
                                {title.replace(/\s*\([^)]+\)$/, "")}
                              </p>
                            )}
                            <p className="mt-1 flex items-center gap-1 text-xs text-ink-faint">
                              <MapPin className="h-3 w-3 shrink-0 text-brand-700" />
                              <span className="truncate">{formatVenueLine(c.venue, c.venue_meta)}</span>
                            </p>
                          </div>
                        </div>
                        <a
                          href={getHallDirectionsUrl(c.venue, c.venue_meta)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-bg/70 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:border-brand-300 hover:bg-brand-50"
                          title={`Directions to ${c.venue}`}
                        >
                          <Compass className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Directions</span>
                        </a>
                      </div>
                    );
                  })}

                  {dayClasses.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-ink-faint">
                      {loadingAcademics ? (
                        "Loading timetable…"
                      ) : studentDepartment && studentLevel ? (
                        `No classes scheduled on ${day} for ${scopeLabel}.`
                      ) : (
                        <span>
                          Set your college, department, and level in{" "}
                          <Link href="/profile" className="font-semibold text-brand-700 underline underline-offset-2">
                            Profile
                          </Link>{" "}
                          to see your classes.
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex flex-col divide-y divide-line">
                {registeredCourses.map((c) => (
                  <div key={c.id} className="flex items-center gap-3 py-3 first:pt-1 last:pb-1">
                    <span className="shrink-0 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold tracking-wide text-brand-700">
                      {c.code}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink">{c.title}</p>
                      {c.lecturer && <p className="text-xs text-ink-faint">{c.lecturer}</p>}
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-ink-soft">
                      {c.units}u
                    </span>
                  </div>
                ))}

                {registeredCourses.length === 0 && (
                  <p className="py-8 text-center text-sm text-ink-faint">
                    {loadingAcademics
                      ? "Loading your courses…"
                      : studentDepartment && studentLevel
                        ? `No courses listed yet for ${scopeLabel}.`
                        : "Set your college, department, and level in Profile to view your courses."}
                  </p>
                )}
              </div>
            )}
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
