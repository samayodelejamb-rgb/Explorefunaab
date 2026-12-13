"use client";

import { useState } from "react";
import { Plus, X, Globe } from "lucide-react";
import { colleges, levels } from "@/lib/mock-data";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

function emptyCourse(department, level) {
  return { id: `c-${Date.now()}-${Math.random()}`, code: "", title: "", units: "", lecturer: "", department, level };
}
function emptySlot(department, level) {
  return { id: `t-${Date.now()}-${Math.random()}`, day: "Monday", time: "", course: "", venue: "", department, level };
}

// The course + timetable form shared by Admin, College Presidents, and Course
// Reps. `fixedCollege`, `fixedDepartment`, and `fixedLevel` lock scope when set;
// `onSubmit(data)` decides what happens next.
export function TimetableUpdateForm({
  fixedCollege = null,
  fixedDepartment = null,
  fixedLevel = null,
  onSubmit,
  title,
  description,
  submitLabel,
  submitIcon: SubmitIcon = Globe,
  successMessage,
}) {
  const initialCollege = fixedCollege ?? colleges[0].id;
  const initialDepartments = colleges.find((c) => c.id === initialCollege)?.departments ?? [];
  const initialDepartment = fixedDepartment || initialDepartments[0] || "";
  const initialLevel = fixedLevel || levels[0];

  const [college, setCollege] = useState(initialCollege);
  const [department, setDepartment] = useState(initialDepartment);
  const [level, setLevel] = useState(initialLevel);
  const [semesterLabel, setSemesterLabel] = useState("");
  const [note, setNote] = useState("");
  const [courses, setCourses] = useState(null);
  const [timetable, setTimetable] = useState(null);

  // Inline success notice — publishing is instant and live on /academics,
  // so the form stays put for back-to-back colleges, departments, or levels.
  const [justPublished, setJustPublished] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const departments = colleges.find((c) => c.id === college)?.departments ?? [];
  const activeDept = fixedDepartment || department || departments[0] || "";
  const activeLevel = fixedLevel || level;

  function switchCollege(id) {
    setCollege(id);
    const nextDepts = colleges.find((c) => c.id === id)?.departments ?? [];
    const nextDept = nextDepts[0] ?? "";
    setDepartment(nextDept);
    const swap = (rows) => (rows ? rows.map((r) => ({ ...r, department: nextDept })) : rows);
    setCourses(swap);
    setTimetable(swap);
    setJustPublished(null);
  }

  function switchDepartment(nextDept) {
    const prevDept = department;
    setDepartment(nextDept);
    const swap = (rows) =>
      rows ? rows.map((r) => (r.department === prevDept || !r.department ? { ...r, department: nextDept } : r)) : rows;
    setCourses(swap);
    setTimetable(swap);
    setJustPublished(null);
  }

  function switchLevel(nextLevel) {
    const prevLevel = level;
    setLevel(nextLevel);
    const swap = (rows) =>
      rows ? rows.map((r) => (r.level === prevLevel || !r.level ? { ...r, level: nextLevel } : r)) : rows;
    setCourses(swap);
    setTimetable(swap);
    setJustPublished(null);
  }

  function startEditing() {
    if (!courses) setCourses([emptyCourse(activeDept, activeLevel)]);
    if (!timetable) setTimetable([emptySlot(activeDept, activeLevel)]);
  }

  function updateRow(setter, id, field, value) {
    if (!setter) return;
    setter((prev) => (prev ?? []).map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  }
  function addRow(setter, factory) {
    startEditing();
    setter((prev) => [...(prev ?? []), factory(activeDept, activeLevel)]);
  }
  function removeRow(setter, id) {
    if (!setter) return;
    setter((prev) => (prev ?? []).filter((r) => r.id !== id));
  }

  async function handlePublish(e) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    setJustPublished(null);
    try {
      const result = await onSubmit({
        college: fixedCollege || college,
        semesterLabel,
        note,
        courses: (courses ?? [])
          .filter((c) => c.code.trim())
          .map((c) => ({
            ...c,
            department: fixedDepartment || c.department || activeDept,
            level: fixedLevel || c.level || activeLevel,
          })),
        timetable: (timetable ?? [])
          .filter((t) => t.course.trim())
          .map((t) => ({
            ...t,
            department: fixedDepartment || t.department || activeDept,
            level: fixedLevel || t.level || activeLevel,
          })),
      });
      setJustPublished(successMessage(result));
      setSemesterLabel("");
      setNote("");
      setCourses(null);
      setTimetable(null);
    } catch (err) {
      setSubmitError(err?.message || "Could not publish timetable update.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handlePublish} className="card flex flex-col gap-6 p-5" onClick={startEditing}>
      <div>
        <h2 className="font-display text-base font-semibold text-ink">{title}</h2>
        <p className="text-sm text-ink-soft">{description}</p>
        {justPublished && (
          <div role="status" className="mt-3 flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-700">
            <Globe className="h-4 w-4 shrink-0" /> {justPublished}
          </div>
        )}
        {submitError && (
          <div role="alert" className="mt-3 rounded-xl bg-tagred-bg px-3 py-2 text-sm text-tagred-text">
            {submitError}
          </div>
        )}
      </div>

      {/* --- Overview --- */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fixedCollege ? (
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-ink-soft">College</span>
            <p className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink">
              {colleges.find((c) => c.id === fixedCollege)?.name ?? fixedCollege}
            </p>
          </div>
        ) : (
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-ink-soft">College</span>
            <select
              value={college}
              onChange={(e) => switchCollege(e.target.value)}
              className="rounded-lg border border-line bg-bg px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            >
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-ink-soft">Semester</span>
          <input
            required
            value={semesterLabel}
            onChange={(e) => { startEditing(); setSemesterLabel(e.target.value); }}
            placeholder="2026/2027 First Semester"
            className="rounded-lg border border-line bg-bg px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </label>

        {fixedDepartment ? (
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-ink-soft">Department</span>
            <p className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink">
              {fixedDepartment}
            </p>
          </div>
        ) : (
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-ink-soft">Department</span>
            <select
              value={department}
              onChange={(e) => switchDepartment(e.target.value)}
              className="rounded-lg border border-line bg-bg px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            >
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        )}

        {fixedLevel ? (
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-ink-soft">Level</span>
            <p className="rounded-lg border border-line bg-bg px-3 py-2 text-sm text-ink">
              {fixedLevel}
            </p>
          </div>
        ) : (
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-ink-soft">Level</span>
            <select
              value={level}
              onChange={(e) => switchLevel(e.target.value)}
              className="rounded-lg border border-line bg-bg px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            >
              {levels.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-ink-soft">What&apos;s changing, and why</span>
        <textarea
          required
          rows={2}
          value={note}
          onChange={(e) => { startEditing(); setNote(e.target.value); }}
          placeholder="e.g. 300L Civil Engineering timetable and registered courses."
          className="resize-none rounded-lg border border-line bg-bg px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
        />
      </label>

      {/* --- Courses --- */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-semibold text-ink">Courses</p>
          <button
            type="button"
            onClick={() => addRow(setCourses, emptyCourse)}
            className="flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            <Plus className="h-3.5 w-3.5" /> Add Course
          </button>
        </div>
        <div className="flex flex-col gap-3">
          {(courses ?? []).map((c) => (
            <div key={c.id} className="grid grid-cols-1 gap-2 rounded-xl border border-line bg-bg p-3 sm:grid-cols-[1.2fr_0.65fr_0.9fr_1.5fr_0.55fr_1.1fr_auto]">
              {fixedDepartment ? (
                <span className="flex items-center truncate rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink-soft">
                  {fixedDepartment}
                </span>
              ) : (
                <select
                  value={c.department}
                  onChange={(e) => updateRow(setCourses, c.id, "department", e.target.value)}
                  className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                >
                  {departments.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              )}
              {fixedLevel ? (
                <span className="flex items-center rounded-lg border border-line bg-surface px-2 py-1.5 text-xs text-ink-soft">
                  {fixedLevel}
                </span>
              ) : (
                <select
                  value={c.level}
                  onChange={(e) => updateRow(setCourses, c.id, "level", e.target.value)}
                  className="rounded-lg border border-line bg-surface px-2 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                >
                  {levels.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              )}
              <input placeholder="Code (CSC 301)" value={c.code} onChange={(e) => updateRow(setCourses, c.id, "code", e.target.value)} className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm focus:border-brand-500 focus:outline-none" />
              <input placeholder="Title" value={c.title} onChange={(e) => updateRow(setCourses, c.id, "title", e.target.value)} className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm focus:border-brand-500 focus:outline-none" />
              <input type="number" min="0" placeholder="Units" value={c.units} onChange={(e) => updateRow(setCourses, c.id, "units", e.target.value)} className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm focus:border-brand-500 focus:outline-none" />
              <input placeholder="Lecturer" value={c.lecturer} onChange={(e) => updateRow(setCourses, c.id, "lecturer", e.target.value)} className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm focus:border-brand-500 focus:outline-none" />
              <button type="button" onClick={() => removeRow(setCourses, c.id)} className="flex items-center justify-center rounded-lg border border-line px-2 py-1.5 text-ink-faint hover:border-red-300 hover:text-red-600">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {!courses && <p className="text-sm text-ink-faint">No courses yet — use “Add Course” to add rows.</p>}
        </div>
      </section>

      {/* --- Timetable --- */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-semibold text-ink">Timetable slots</p>
          <button
            type="button"
            onClick={() => addRow(setTimetable, emptySlot)}
            className="flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
          >
            <Plus className="h-3.5 w-3.5" /> Add Slot
          </button>
        </div>
        <div className="flex flex-col gap-3">
          {(timetable ?? []).map((t) => (
            <div key={t.id} className="grid grid-cols-1 gap-2 rounded-xl border border-line bg-bg p-3 sm:grid-cols-[1.2fr_0.65fr_0.8fr_0.95fr_0.95fr_1.15fr_auto]">
              {fixedDepartment ? (
                <span className="flex items-center truncate rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs text-ink-soft">
                  {fixedDepartment}
                </span>
              ) : (
                <select
                  value={t.department}
                  onChange={(e) => updateRow(setTimetable, t.id, "department", e.target.value)}
                  className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                >
                  {departments.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              )}
              {fixedLevel ? (
                <span className="flex items-center rounded-lg border border-line bg-surface px-2 py-1.5 text-xs text-ink-soft">
                  {fixedLevel}
                </span>
              ) : (
                <select
                  value={t.level}
                  onChange={(e) => updateRow(setTimetable, t.id, "level", e.target.value)}
                  className="rounded-lg border border-line bg-surface px-2 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                >
                  {levels.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              )}
              <select value={t.day} onChange={(e) => updateRow(setTimetable, t.id, "day", e.target.value)} className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm focus:border-brand-500 focus:outline-none">
                {DAYS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <input placeholder="Time (9:00 – 11:00)" value={t.time} onChange={(e) => updateRow(setTimetable, t.id, "time", e.target.value)} className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm focus:border-brand-500 focus:outline-none" />
              <input placeholder="Course code" value={t.course} onChange={(e) => updateRow(setTimetable, t.id, "course", e.target.value)} className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm focus:border-brand-500 focus:outline-none" />
              <input placeholder="Venue" value={t.venue} onChange={(e) => updateRow(setTimetable, t.id, "venue", e.target.value)} className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm focus:border-brand-500 focus:outline-none" />
              <button type="button" onClick={() => removeRow(setTimetable, t.id)} className="flex items-center justify-center rounded-lg border border-line px-2 py-1.5 text-ink-faint hover:border-red-300 hover:text-red-600">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {!timetable && <p className="text-sm text-ink-faint">No slots yet — use “Add Slot” to add rows.</p>}
        </div>
      </section>

      <button
        type="submit"
        disabled={submitting}
        className="flex items-center justify-center gap-2 rounded-full bg-brand-600 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
      >
        <SubmitIcon className="h-4 w-4" /> {submitting ? "Publishing…" : submitLabel}
      </button>
    </form>
  );
}
