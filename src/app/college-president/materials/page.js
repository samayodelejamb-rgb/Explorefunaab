"use client";

import { useEffect, useState } from "react";
import { FolderUp, FileText, Trash2, UploadCloud, CheckCircle2 } from "lucide-react";
import { CPShell } from "@/components/college-president/cp-shell";
import { PageHeader } from "@/components/page-header";
import { SectionHeader } from "@/components/home/section-header";
import { useAuth } from "@/lib/auth-context";
import { useAdminStore } from "@/lib/admin-store";
import { colleges, levels, MATERIAL_KINDS } from "@/lib/mock-data";
import { formatScopeLabel } from "@/lib/academics-utils";

function formatFileSize(bytes) {
  if (!bytes) return "1.2 MB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function CollegePresidentMaterialsPage() {
  const { session } = useAuth();
  const {
    courseMaterials,
    timetableUpdates,
    publishCourseMaterial,
    deleteCourseMaterial,
    ensureMaterialsLoaded,
    ensureTimetablesLoaded,
  } = useAdminStore();

  useEffect(() => {
    ensureMaterialsLoaded({ bypassProxy: true });
    ensureTimetablesLoaded();
  }, [ensureMaterialsLoaded, ensureTimetablesLoaded]);

  const collegeId = session?.college ?? "";
  const departments = colleges.find((c) => c.id === collegeId)?.departments ?? [];
  const collegeCourses = timetableUpdates
    .filter((u) => u.college === collegeId)
    .flatMap((u) => u.courses ?? []);

  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [level, setLevel] = useState(levels[0]);
  const [courseCode, setCourseCode] = useState("");
  const [courseTitle, setCourseTitle] = useState("");
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState(MATERIAL_KINDS[0]);
  const [academicSession, setAcademicSession] = useState("2025/2026");
  const [format, setFormat] = useState("PDF");
  const [size, setSize] = useState("");
  const [fileName, setFileName] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [justUploaded, setJustUploaded] = useState(null);

  const department = selectedDepartment ?? (departments[0] ?? "");

  function handleCourseCodeChange(val) {
    setCourseCode(val);
    const match = collegeCourses.find((c) => c.code.toLowerCase() === val.trim().toLowerCase());
    if (match) {
      if (!courseTitle) setCourseTitle(match.title);
      if (match.department && (selectedDepartment === null || !selectedDepartment)) {
        setSelectedDepartment(match.department);
      }
      if (match.level) setLevel(match.level);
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

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setJustUploaded(null);

    try {
      const entry = await publishCourseMaterial({
        courseCode: courseCode.trim().toUpperCase(),
        courseTitle: courseTitle.trim(),
        title: title.trim(),
        kind,
        session: academicSession.trim(),
        format: format.trim().toUpperCase() || "PDF",
        size: size.trim() || "1.2 MB",
        college: collegeId,
        department,
        level: level === "ALL" ? "" : level,
        file: selectedFile,
      });

      setJustUploaded(`${entry.courseCode} (${formatScopeLabel(entry.department, entry.level)}): ${entry.title} is now live on /academics/materials`);
      setCourseCode("");
      setCourseTitle("");
      setTitle("");
      setFileName("");
      setSelectedFile(null);
      setSize("");
      setFormat("PDF");
    } catch (err) {
      setError(err?.message || "Could not upload course material.");
    } finally {
      setSubmitting(false);
    }
  }

  const collegeMaterials = courseMaterials.filter(
    (m) => m.college === collegeId || m.uploadedBy === session?.name
  );

  return (
    <CPShell>
      <PageHeader
        eyebrow="College President"
        title="Course Materials"
        subtitle={`Upload verified lecture notes, slides, and past questions for ${collegeId}`}
      />

      <div className="flex flex-col gap-8 p-4 lg:p-6">
        <form onSubmit={handleSubmit} className="card flex flex-col gap-5 p-5">
          <div>
            <h2 className="font-display text-base font-semibold text-ink">Upload a material</h2>
            <p className="text-sm text-ink-soft">
              Files upload directly to Neon Object Storage and appear immediately on /academics/materials.
            </p>
            {justUploaded && (
              <div
                role="status"
                className="mt-3 flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-700"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" /> {justUploaded}
              </div>
            )}
            {error && (
              <div role="alert" className="mt-3 rounded-xl bg-tagred-bg px-3 py-2 text-sm text-tagred-text">
                {error}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink-soft">Department</span>
              <select
                value={department}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="rounded-lg border border-line bg-bg px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
                <option value="">All departments (college-wide)</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink-soft">Level</span>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="rounded-lg border border-line bg-bg px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                {levels.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
                <option value="ALL">All levels</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink-soft">Course code</span>
              <input
                required
                list="cp-course-codes"
                value={courseCode}
                onChange={(e) => handleCourseCodeChange(e.target.value)}
                placeholder="e.g. AEC 301"
                className="rounded-lg border border-line bg-bg px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
              <datalist id="cp-course-codes">
                {collegeCourses.map((c) => (
                  <option key={c.id} value={c.code}>
                    {c.title}
                  </option>
                ))}
              </datalist>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink-soft">Course title</span>
              <input
                required
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder="e.g. Farm Management"
                className="rounded-lg border border-line bg-bg px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-xs font-medium text-ink-soft">Material title</span>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Lecture notes, weeks 1 to 6"
                className="rounded-lg border border-line bg-bg px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink-soft">Material type</span>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value)}
                className="rounded-lg border border-line bg-bg px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              >
                {MATERIAL_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink-soft">Academic session</span>
              <input
                required
                value={academicSession}
                onChange={(e) => setAcademicSession(e.target.value)}
                placeholder="2025/2026"
                className="rounded-lg border border-line bg-bg px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink-soft">File format</span>
              <input
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                placeholder="PDF"
                className="rounded-lg border border-line bg-bg px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink-soft">File size</span>
              <input
                value={size}
                onChange={(e) => setSize(e.target.value)}
                placeholder="e.g. 2.4 MB"
                className="rounded-lg border border-line bg-bg px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </label>
          </div>

          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-line bg-bg/60 px-4 py-6 text-center transition hover:border-brand-300">
            <UploadCloud className="h-6 w-6 text-brand-600" />
            <span className="text-sm font-medium text-ink">
              {fileName ? `Selected: ${fileName}` : "Choose a PDF, PPTX, or DOCX file (up to 25 MB)"}
            </span>
            <span className="text-xs text-ink-faint">
              Selecting a file uploads directly to Neon Object Storage and auto-fills metadata above
            </span>
            <input
              type="file"
              accept=".pdf,.ppt,.pptx,.doc,.docx"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-fit items-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
          >
            <FolderUp className="h-4 w-4" /> {submitting ? "Uploading…" : "Publish material"}
          </button>
        </form>

        <section>
          <SectionHeader
            icon={FileText}
            title={`Uploaded materials (${collegeMaterials.length})`}
            subtitle="Materials published for your college"
          />
          <div className="mt-3 flex flex-col gap-3">
            {collegeMaterials.map((m) => (
              <div
                key={m.id}
                className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <FileText className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {m.courseCode}: {m.title}
                    </p>
                    <p className="text-xs text-ink-faint">
                      {m.courseTitle} · {formatScopeLabel(m.department, m.level)} · {m.kind} · {m.session} · {m.format} {m.size} · {m.addedAt}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCourseMaterial(m.id)}
                  className="flex w-fit items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-red-300 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            ))}
            {collegeMaterials.length === 0 && (
              <p className="py-8 text-center text-sm text-ink-faint">
                No materials uploaded for {collegeId} yet.
              </p>
            )}
          </div>
        </section>
      </div>
    </CPShell>
  );
}
