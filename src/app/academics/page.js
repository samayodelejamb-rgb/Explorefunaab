"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Clock,
  MapPin,
  BookOpen,
  ClipboardList,
  AlertCircle,
  BadgeCheck,
  FolderOpen,
  ShieldQuestion,
  ChevronRight,
  Search,
  Compass,
  Trophy,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { SectionHeader } from "@/components/home/section-header";
import { apiRequest, unwrapList } from "@/lib/api";
import { mapApiAnnouncement } from "@/lib/media-utils";
import { materialMatchesScope } from "@/lib/academics-utils";
import { useAdminStore } from "@/lib/admin-store";
import { useMyAcademics } from "@/lib/use-my-academics";
import { getHallDirectionsUrl } from "@/lib/funaab-navigation";

const BAR_COLORS = ["bg-brand-500", "bg-accent-500", "bg-violet-600"];

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const LEVELS = ["All", "100L", "200L", "300L", "400L", "500L", "600L"];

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

function AcademicsContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [viewMode, setViewMode] = useState(initialQuery ? "timtec" : "personal");
  const [day, setDay] = useState("Monday");
  const [notices, setNotices] = useState([]);
  const [loadingNotices, setLoadingNotices] = useState(true);

  const [timtecQuery, setTimtecQuery] = useState(initialQuery);
  const [timtecDay, setTimtecDay] = useState("All");
  const [timtecLevel, setTimtecLevel] = useState("All");
  const [timtecData, setTimtecData] = useState({
    semester_label: "2026/2027 First Semester",
    version: "TIMTEC v4.0",
    wednesday_sports: "Wednesday 2:00 PM – 6:00 PM (University Sports Reserve)",
    total_slots: 1375,
    filtered_count: 0,
    slots: [],
  });
  const [loadingTimtec, setLoadingTimtec] = useState(Boolean(initialQuery));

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

  useEffect(() => {
    if (viewMode !== "timtec") return undefined;
    let active = true;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      if (timtecQuery.trim()) params.set("q", timtecQuery.trim());
      if (timtecDay !== "All") params.set("day", timtecDay);
      if (timtecLevel !== "All") params.set("level", timtecLevel);
      params.set("limit", "60");

      apiRequest(`/academics/timtec/?${params.toString()}`, { auth: false }).then((res) => {
        if (!active) return;
        if (res.ok && res.data) {
          setTimtecData(res.data);
        }
        setLoadingTimtec(false);
      });
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [viewMode, timtecQuery, timtecDay, timtecLevel]);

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
      <PageHeader eyebrow="Your semester" title="Academics" subtitle="Your timetable, official TIMTEC v4.0 lookup, courses, and notices" />

      <div className="grid gap-8 p-4 lg:grid-cols-[1fr_320px] lg:gap-6 lg:p-6">
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="tablist" className="inline-grid grid-cols-2 gap-1 rounded-2xl border border-line bg-surface p-1 shadow-xs">
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "personal"}
                onClick={() => setViewMode("personal")}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-[13px] ${
                  viewMode === "personal" ? "bg-brand-700 text-white shadow-xs" : "text-ink-soft hover:text-ink"
                }`}
              >
                My Schedule
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === "timtec"}
                onClick={() => {
                  setLoadingTimtec(true);
                  setViewMode("timtec");
                }}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-[13px] ${
                  viewMode === "timtec" ? "bg-brand-700 text-white shadow-xs" : "text-ink-soft hover:text-ink"
                }`}
              >
                All TIMTEC v4.0
              </button>
            </div>

            {hasPublishedCourses && viewMode === "personal" && (
              <div className="flex items-center gap-2 rounded-xl bg-brand-50 px-3.5 py-2 text-xs text-brand-700">
                <BadgeCheck className="h-4 w-4 shrink-0" />
                {publishedUpdate.author
                  ? `${publishedUpdate.author} · ${publishedUpdate.semesterLabel}`
                  : `TIMTEC Official · ${publishedUpdate.semesterLabel}`}
              </div>
            )}
          </div>

          {viewMode === "personal" ? (
            <>
              <section className="card p-5">
                <SectionHeader icon={Clock} title="Timetable" />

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
                  {dayClasses.map((c, i) => (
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
                          <p className="mt-1 text-sm font-semibold text-ink">{c.course}</p>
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
                          : "Update your college, department, and level in your profile to see matching courses, or browse All TIMTEC v4.0."}
                    </p>
                  )}
                </div>
              </section>
            </>
          ) : (
            <section className="card p-5">
              <SectionHeader
                icon={Search}
                title="Official Master TIMTEC v4.0"
                subtitle={`${timtecData.semester_label} · ${timtecData.total_slots?.toLocaleString() || "1,375"} official lecture & practical slots`}
              />

              <div className="mb-4 flex flex-col gap-3">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <label className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                    <input
                      type="search"
                      value={timtecQuery}
                      onChange={(e) => {
                        setLoadingTimtec(true);
                        setTimtecQuery(e.target.value);
                      }}
                      placeholder="Search course, hall, or college (e.g. CSC 209, R 205, AUD III)"
                      className="w-full rounded-xl border border-line bg-bg py-2.5 pl-9 pr-3 text-sm text-ink outline-none transition focus:border-brand-400"
                    />
                  </label>
                  <select
                    aria-label="Filter by level"
                    value={timtecLevel}
                    onChange={(e) => {
                      setLoadingTimtec(true);
                      setTimtecLevel(e.target.value);
                    }}
                    className="rounded-xl border border-line bg-bg px-3 py-2.5 text-sm font-medium text-ink outline-none transition focus:border-brand-400"
                  >
                    {LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl === "All" ? "All Levels" : lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {["All", ...DAYS].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setLoadingTimtec(true);
                        setTimtecDay(d);
                      }}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        timtecDay === d
                          ? "bg-brand-700 text-white"
                          : "border border-line bg-bg text-ink-soft hover:border-brand-300"
                      }`}
                    >
                      {d === "All" ? "All Days" : d.slice(0, 3)}
                    </button>
                  ))}
                  <span className="ml-auto text-xs text-ink-faint">
                    {loadingTimtec
                      ? "Searching…"
                      : `Showing ${timtecData.slots?.length || 0}${timtecData.filtered_count > 60 ? ` of ${timtecData.filtered_count}` : ""} matches`}
                  </span>
                </div>

                {(timtecDay === "All" || timtecDay === "Wednesday") && (
                  <div className="flex items-center gap-2 rounded-xl border border-amber-200/70 bg-amber-50/70 px-3 py-2 text-xs text-amber-800">
                    <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>{timtecData.wednesday_sports || "Wednesdays 2:00 PM – 6:00 PM: University Sports Reserve"}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-3">
                {(timtecData.slots || []).map((s, idx) => (
                  <div
                    key={`${s.course}-${s.day}-${s.time}-${s.venue}-${idx}`}
                    className="flex items-stretch justify-between gap-3 rounded-2xl border border-line bg-bg/75 p-3.5 transition hover:border-brand-300/60"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-md bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">
                          {s.day}
                        </span>
                        <span className="font-semibold text-ink-soft">{s.time}</span>
                        {s.level && (
                          <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-faint ring-1 ring-line">
                            {s.level}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-ink">{s.course}</p>
                      {s.scopes?.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {s.scopes.slice(0, 2).map(([col, dept]) => (
                            <span
                              key={`${col}-${dept}`}
                              className="rounded-md bg-surface px-1.5 py-0.5 text-[10.5px] font-medium text-ink-soft ring-1 ring-line"
                            >
                              {col} · {dept}
                            </span>
                          ))}
                          {s.scopes.length > 2 && (
                            <span className="rounded-md bg-surface px-1.5 py-0.5 text-[10.5px] font-medium text-ink-faint ring-1 ring-line">
                              +{s.scopes.length - 2} more
                            </span>
                          )}
                        </div>
                      )}
                      <VenueDetailsRow venue={s.venue} venueMeta={s.venue_meta} />
                    </div>
                    <a
                      href={getHallDirectionsUrl(s.venue, s.venue_meta)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 self-center rounded-xl border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-brand-700 transition hover:border-brand-300 hover:bg-brand-50"
                      title={`Directions to ${s.venue}`}
                    >
                      <Compass className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Directions</span>
                    </a>
                  </div>
                ))}

                {!loadingTimtec && (timtecData.slots || []).length === 0 && (
                  <p className="rounded-2xl border border-dashed border-line py-8 text-center text-sm text-ink-faint">
                    No official TIMTEC v4.0 slots matched that search. Try a code like CSC 209, GNS 111, or R 205.
                  </p>
                )}
              </div>
            </section>
          )}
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

export default function AcademicsPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <PageHeader eyebrow="Your semester" title="Academics" subtitle="Loading timetable and official TIMTEC v4.0 courses…" />
          <div className="p-6 text-sm text-ink-faint">Loading…</div>
        </AppShell>
      }
    >
      <AcademicsContent />
    </Suspense>
  );
}
