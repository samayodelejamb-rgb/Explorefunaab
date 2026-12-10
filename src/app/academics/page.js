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

function VenueDetailsRow({ venue, venueMeta }) {
  const details = [
    venueMeta?.building && venueMeta.building.toUpperCase() !== String(venue || "").trim().toUpperCase()
      ? venueMeta.building
      : null,
    venueMeta?.floor || null,
    venueMeta?.capacity ? `${venueMeta.capacity} seats` : null,
  ].filter(Boolean);

  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-faint">
      <span className="inline-flex items-center gap-1 font-medium text-ink-soft">
        <MapPin className="h-3 w-3 text-brand-700" /> {venue}
      </span>
      {details.length > 0 && (
        <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-soft ring-1 ring-line">
          {details.join(" · ")}
        </span>
      )}
      {venueMeta?.landmark && (
        <span className="text-[11px] text-ink-faint">{venueMeta.landmark}</span>
      )}
    </div>
  );
}

export default function AcademicsPage() {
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

  return (
    <AppShell>
      <PageHeader
        eyebrow={scopeLabel || "Your semester"}
        title="Academics"
        subtitle="Your class timetable, registered courses, study materials, and campus notices"
      />

      <div className="grid gap-8 p-4 lg:grid-cols-[1fr_320px] lg:gap-6 lg:p-6">
        <div className="flex flex-col gap-8 lg:gap-6">
          {hasPublishedCourses && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-50 px-4 py-2.5 text-xs text-brand-700">
              <span className="flex items-center gap-2 font-medium">
                <BadgeCheck className="h-4 w-4 shrink-0" />
                {publishedUpdate.author && publishedUpdate.authorRole === "College President"
                  ? `Updated by ${publishedUpdate.author} (College President) · ${publishedUpdate.semesterLabel}`
                  : `Official Timetable · ${publishedUpdate.semesterLabel}`}
              </span>
              {scopeLabel && <span className="font-semibold">{scopeLabel}</span>}
            </div>
          )}

          <section className="card p-5">
            <SectionHeader icon={Clock} title="My Schedule" subtitle={scopeLabel || undefined} />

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
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200/70 bg-amber-50/70 px-3.5 py-2 text-xs font-medium text-amber-800">
                <Trophy className="h-4 w-4 shrink-0 text-amber-600" />
                <span>2:00 PM – 6:00 PM is reserved university-wide for Wednesday Sports (lecture-free).</span>
              </div>
            )}

            <div className="flex flex-col gap-3">
              {dayClasses.map((c, i) => {
                const title = courseTitleMap.get(c.course);
                return (
                  <div
                    key={c.id}
                    className="flex items-stretch justify-between gap-3 rounded-2xl border border-line bg-bg/75 p-3.5 transition hover:border-brand-300/60"
                  >
                    <div className="flex min-w-0 flex-1 items-stretch gap-3">
                      <span className={`w-1 shrink-0 rounded-full ${BAR_COLORS[i % BAR_COLORS.length]}`} />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
                          <Clock className="h-3.5 w-3.5 text-ink-faint" /> {c.time}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-ink">
                          {c.course}
                          {title && (
                            <span className="ml-2 font-normal text-ink-soft">
                              {title.replace(/\s*\([^)]+\)$/, "")}
                            </span>
                          )}
                        </p>
                        <VenueDetailsRow venue={c.venue} venueMeta={c.venue_meta} />
                      </div>
                    </div>
                    <a
                      href={getHallDirectionsUrl(c.venue, c.venue_meta)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 self-center rounded-xl border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-brand-700 transition hover:border-brand-300 hover:bg-brand-50"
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
          </section>

          <section className="card p-5">
            <SectionHeader
              icon={BookOpen}
              title="Registered Courses"
              subtitle={`${registeredCourses.length} courses this semester${scopeLabel ? ` · ${scopeLabel}` : ""}`}
            />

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
                      ? `No courses listed yet for ${scopeLabel}.`
                      : "Set your college, department, and level in Profile to view your courses."}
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
