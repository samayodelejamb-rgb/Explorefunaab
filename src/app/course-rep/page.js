"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  FolderUp,
  CalendarClock,
  Clock,
  ShieldX,
  RefreshCw,
  Trash2,
  Plus,
  FileText,
  UploadCloud,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";
import { RequireAuth } from "@/components/require-auth";
import { PageHeader } from "@/components/page-header";
import { ClassUpdateComposer } from "@/components/academics/class-update-composer";
import { useAuth } from "@/lib/auth-context";
import { useAdminStore } from "@/lib/admin-store";
import { apiRequest, invalidateCachedApi } from "@/lib/api";
import { MATERIAL_KINDS } from "@/lib/mock-data";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

function formatFileSize(bytes) {
  if (!bytes) return "1.2 MB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function CourseRepStatusGate({ status, reviewNote, onRefresh }) {
  const isRejected = status === "rejected";
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-16 text-center">
      <span
        className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
          isRejected ? "bg-tagred-bg text-tagred-text" : "bg-amber-50 text-amber-600"
        }`}
      >
        {isRejected ? <ShieldX className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
      </span>
      <h1 className="font-display text-lg font-semibold text-ink">
        {isRejected ? "Course Rep request not approved" : "Waiting for College President approval"}
      </h1>
      <p className="text-sm text-ink-soft">
        {isRejected
          ? reviewNote || "Your College President declined or replaced this Course Rep seat."
          : "Your College President needs to approve your Course Rep request before you can post live updates, edit your class schedule, or upload materials."}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {!isRejected && (
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            <RefreshCw className="h-4 w-4" /> Check status
          </button>
        )}
        <Link
          href="/academics"
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-brand-300"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Academics
        </Link>
      </div>
    </div>
  );
}

export default function CourseRepDashboardPage() {
  const { session, refreshProfile } = useAuth();
  const {
    courseMaterials,
    publishCourseMaterial,
    deleteCourseMaterial,
    publishTimetableUpdate,
    ensureMaterialsLoaded,
  } = useAdminStore();

  const [tab, setTab] = useState("updates");
  const [liveUpdates, setLiveUpdates] = useState([]);
  const [loadingUpdates, setLoadingUpdates] = useState(false);

  // Materials upload state
  const [courseCode, setCourseCode] = useState("");
  const [courseTitle, setCourseTitle] = useState("");
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState(MATERIAL_KINDS[0]);
  const [academicSession, setAcademicSession] = useState("2025/2026");
  const [format, setFormat] = useState("PDF");
  const [size, setSize] = useState("");
  const [fileName, setFileName] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [matSubmitting, setMatSubmitting] = useState(false);
  const [matMsg, setMatMsg] = useState(null);
  const [matErr, setMatErr] = useState(null);

  // Permanent timetable editor state
  const [semesterLabel, setSemesterLabel] = useState("First Semester 2026/2027");
  const [ttNote, setTtNote] = useState("");
  const [slots, setSlots] = useState([{ day: "Monday", time: "8:00 AM - 10:00 AM", course: "", venue: "" }]);
  const [ttSubmitting, setTtSubmitting] = useState(false);
  const [ttMsg, setTtMsg] = useState(null);
  const [ttErr, setTtErr] = useState(null);

  const college = session?.college ?? "";
  const department = session?.department ?? "";
  const level = session?.level ?? "";

  const loadUpdates = useCallback(async () => {
    if (!college) return;
    setLoadingUpdates(true);
    const params = new URLSearchParams({ college });
    if (department) params.set("department", department);
    if (level) params.set("level", level);
    const res = await apiRequest(`/academics/class-updates/?${params.toString()}`);
    if (res.ok && Array.isArray(res.data)) {
      setLiveUpdates(res.data);
    }
    setLoadingUpdates(false);
  }, [college, department, level]);

  useEffect(() => {
    if (session?.role === "course_rep" && session?.status === "approved") {
      loadUpdates();
      ensureMaterialsLoaded({ bypassProxy: true });
    }
  }, [session?.role, session?.status, loadUpdates, ensureMaterialsLoaded]);

  async function handleDeleteUpdate(id) {
    const res = await apiRequest(`/academics/class-updates/${id}/`, { method: "DELETE" });
    if (res.ok) {
      invalidateCachedApi("/academics/class-updates");
      setLiveUpdates((prev) => prev.filter((u) => u.id !== id));
    }
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setFileName(file.name);
    const ext = file.name.split(".").pop()?.toUpperCase();
    if (ext) setFormat(ext);
    setSize(formatFileSize(file.size));
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
    }
  }

  async function handleMaterialSubmit(e) {
    e.preventDefault();
    setMatSubmitting(true);
    setMatErr(null);
    setMatMsg(null);
    try {
      const entry = await publishCourseMaterial({
        courseCode: courseCode.trim().toUpperCase(),
        courseTitle: courseTitle.trim(),
        title: title.trim(),
        kind,
        session: academicSession.trim(),
        format: format.trim().toUpperCase() || "PDF",
        size: size.trim() || "1.2 MB",
        college,
        department,
        level,
        file: selectedFile,
      });
      setMatMsg(`Uploaded ${entry.courseCode} — ${entry.title}`);
      setCourseCode("");
      setCourseTitle("");
      setTitle("");
      setFileName("");
      setSelectedFile(null);
      setSize("");
    } catch (err) {
      setMatErr(err.message || "Could not upload material.");
    } finally {
      setMatSubmitting(false);
    }
  }

  async function handleTimetableSubmit(e) {
    e.preventDefault();
    setTtSubmitting(true);
    setTtErr(null);
    setTtMsg(null);
    try {
      const cleanSlots = slots
        .filter((s) => s.course.trim() && s.venue.trim() && s.time.trim())
        .map((s) => ({
          day: s.day,
          time: s.time.trim(),
          course: s.course.trim().toUpperCase(),
          venue: s.venue.trim(),
          department,
          level,
        }));
      if (!cleanSlots.length) {
        setTtErr("Add at least one complete timetable slot.");
        setTtSubmitting(false);
        return;
      }
      const uniqueCourses = Array.from(new Set(cleanSlots.map((s) => s.course))).map((code) => ({
        code,
        title: code,
        units: 2,
        lecturer: "",
        department,
        level,
      }));
      await publishTimetableUpdate({
        college,
        semesterLabel: semesterLabel.trim(),
        note: ttNote.trim(),
        courses: uniqueCourses,
        timetable: cleanSlots,
      });
      setTtMsg(`Published permanent schedule for ${level} ${department}`);
    } catch (err) {
      setTtErr(err.message || "Could not publish schedule.");
    } finally {
      setTtSubmitting(false);
    }
  }

  const cohortMaterials = courseMaterials.filter(
    (m) =>
      m.college === college &&
      (!department || (m.department || "").toLowerCase() === department.toLowerCase()) &&
      (!level || (m.level || "").toUpperCase() === level.toUpperCase())
  );

  return (
    <RequireAuth roles={["course_rep"]} portalName="Course Reps" homeHref="/">
      <div className="min-h-screen bg-bg pb-14">
        <PageHeader
          eyebrow="Course Rep"
          title={`${[level, department].filter(Boolean).join(" ") || "Class"} Workspace`}
          subtitle={`${college} · Post live class alerts, upload materials, and maintain your permanent timetable`}
        >
          <Link
            href="/academics"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> View Student Schedule
          </Link>
        </PageHeader>

        {session?.status !== "approved" ? (
          <CourseRepStatusGate
            status={session?.status}
            reviewNote={session?.reviewNote}
            onRefresh={refreshProfile}
          />
        ) : (
          <div className="mx-auto flex max-w-4xl flex-col gap-5 px-4 pt-5 sm:px-6">
            <div className="inline-flex w-fit flex-wrap gap-1 rounded-full border border-line bg-surface p-1">
              {[
                { id: "updates", label: "Quick Updates", icon: Sparkles },
                { id: "materials", label: "Upload Materials & PQs", icon: FolderUp },
                { id: "timetable", label: "Permanent Timetable", icon: CalendarClock },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    tab === id ? "bg-brand-800 text-white" : "text-ink-soft hover:text-ink"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              ))}
            </div>

            {tab === "updates" && (
              <div className="flex flex-col gap-5">
                <ClassUpdateComposer
                  college={college}
                  department={department}
                  level={level}
                  onPublished={(item) => setLiveUpdates((prev) => [item, ...prev])}
                />

                <section className="card p-5">
                  <h2 className="font-display text-sm font-semibold text-ink">
                    Active Alerts for {level} {department} ({liveUpdates.length})
                  </h2>
                  {loadingUpdates ? (
                    <p className="mt-3 text-xs text-ink-faint">Loading active alerts...</p>
                  ) : liveUpdates.length === 0 ? (
                    <p className="mt-3 text-xs text-ink-faint">
                      No active momentary updates right now.
                    </p>
                  ) : (
                    <ul className="mt-3 divide-y divide-line">
                      {liveUpdates.map((u) => (
                        <li key={u.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink">
                              {u.course_code || "Class Update"} ·{" "}
                              <span className="capitalize text-brand-700">{u.status_type}</span>
                            </p>
                            {(u.new_venue || u.new_time) && (
                              <p className="text-xs font-medium text-ink-soft">
                                {[u.new_venue, u.new_time].filter(Boolean).join(" · ")}
                              </p>
                            )}
                            <p className="mt-0.5 text-xs text-ink-soft">{u.note}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteUpdate(u.id)}
                            aria-label="Remove alert"
                            className="rounded-lg p-1.5 text-ink-faint hover:bg-tagred-bg hover:text-tagred-text"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            )}

            {tab === "materials" && (
              <div className="grid gap-5 lg:grid-cols-2">
                <form onSubmit={handleMaterialSubmit} className="card flex flex-col gap-3 p-5">
                  <h2 className="font-display text-base font-semibold text-ink">
                    Upload Material ({level} {department})
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={courseCode}
                      onChange={(e) => setCourseCode(e.target.value)}
                      placeholder="Course code (e.g. CSC 305)"
                      className="rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      value={courseTitle}
                      onChange={(e) => setCourseTitle(e.target.value)}
                      placeholder="Course title"
                      className="rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Material title (e.g. 2024 Past Questions)"
                    className="rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none"
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      value={kind}
                      onChange={(e) => setKind(e.target.value)}
                      className="rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none"
                    >
                      {MATERIAL_KINDS.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={academicSession}
                      onChange={(e) => setAcademicSession(e.target.value)}
                      placeholder="Session (e.g. 2025/2026)"
                      className="rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none"
                    />
                  </div>
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-brand-300 bg-brand-50/40 px-4 py-4 text-xs font-medium text-brand-800 hover:bg-brand-50">
                    <UploadCloud className="h-4 w-4" />
                    {fileName || "Choose PDF, PPTX, or DOCX file (max 25 MB)"}
                    <input type="file" accept=".pdf,.ppt,.pptx,.doc,.docx" onChange={handleFileChange} className="hidden" />
                  </label>
                  {matErr && <p className="text-xs font-medium text-tagred-text">{matErr}</p>}
                  {matMsg && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-brand-700">
                      <CheckCircle2 className="h-4 w-4" /> {matMsg}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={matSubmitting}
                    className="rounded-full bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-900 disabled:opacity-50"
                  >
                    {matSubmitting ? "Uploading..." : "Publish Material"}
                  </button>
                </form>

                <section className="card p-5">
                  <h2 className="font-display text-base font-semibold text-ink">
                    Uploaded for {level} {department} ({cohortMaterials.length})
                  </h2>
                  {cohortMaterials.length === 0 ? (
                    <p className="mt-3 text-xs text-ink-faint">No materials uploaded for your level yet.</p>
                  ) : (
                    <ul className="mt-3 divide-y divide-line">
                      {cohortMaterials.map((m) => (
                        <li key={m.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink">
                              <FileText className="mr-1 inline h-3.5 w-3.5 text-brand-700" />
                              {m.courseCode} — {m.title}
                            </p>
                            <p className="text-xs text-ink-faint">
                              {m.kind} · {m.session} · {m.format}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteCourseMaterial(m.id)}
                            aria-label="Delete material"
                            className="rounded-lg p-1.5 text-ink-faint hover:bg-tagred-bg hover:text-tagred-text"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            )}

            {tab === "timetable" && (
              <form onSubmit={handleTimetableSubmit} className="card flex flex-col gap-4 p-5">
                <div>
                  <h2 className="font-display text-base font-semibold text-ink">
                    Permanent Schedule ({level} {department})
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-faint">
                    Use this only for permanent semester schedule changes. For one-off shifts or cancellations, use Quick Updates.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={semesterLabel}
                    onChange={(e) => setSemesterLabel(e.target.value)}
                    placeholder="Semester label"
                    className="rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={ttNote}
                    onChange={(e) => setTtNote(e.target.value)}
                    placeholder="Optional note (e.g. Updated by Course Rep)"
                    className="rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink focus:border-brand-600 focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  {slots.map((slot, idx) => (
                    <div key={idx} className="grid gap-2 rounded-xl border border-line bg-bg p-3 sm:grid-cols-4">
                      <select
                        value={slot.day}
                        onChange={(e) => {
                          const next = [...slots];
                          next[idx].day = e.target.value;
                          setSlots(next);
                        }}
                        className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink"
                      >
                        {DAYS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={slot.time}
                        onChange={(e) => {
                          const next = [...slots];
                          next[idx].time = e.target.value;
                          setSlots(next);
                        }}
                        placeholder="8:00 AM - 10:00 AM"
                        className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink"
                      />
                      <input
                        type="text"
                        value={slot.course}
                        onChange={(e) => {
                          const next = [...slots];
                          next[idx].course = e.target.value;
                          setSlots(next);
                        }}
                        placeholder="Course (e.g. CSC 305)"
                        className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink"
                      />
                      <input
                        type="text"
                        value={slot.venue}
                        onChange={(e) => {
                          const next = [...slots];
                          next[idx].venue = e.target.value;
                          setSlots(next);
                        }}
                        placeholder="Venue (e.g. MP 02)"
                        className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink"
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setSlots((prev) => [...prev, { day: "Monday", time: "10:00 AM - 12:00 PM", course: "", venue: "" }])}
                    className="inline-flex w-fit items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-brand-300"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add slot
                  </button>
                </div>

                {ttErr && <p className="text-xs font-medium text-tagred-text">{ttErr}</p>}
                {ttMsg && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-brand-700">
                    <CheckCircle2 className="h-4 w-4" /> {ttMsg}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={ttSubmitting}
                  className="w-fit rounded-full bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-900 disabled:opacity-50"
                >
                  {ttSubmitting ? "Publishing..." : "Publish Permanent Schedule"}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </RequireAuth>
  );
}
