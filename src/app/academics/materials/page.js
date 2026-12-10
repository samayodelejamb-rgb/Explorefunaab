"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Download,
  FileText,
  Presentation,
  FileQuestion,
  ClipboardList,
  FolderOpen,
  Search,
  ShieldQuestion,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { FilterChip } from "@/components/filter-chip";
import { ReportButton } from "@/components/report-button";
import { levels, MATERIAL_KINDS } from "@/lib/mock-data";
import { apiRequest } from "@/lib/api";
import { materialMatchesScope, formatScopeLabel } from "@/lib/academics-utils";
import { useAdminStore } from "@/lib/admin-store";
import { useMyAcademics } from "@/lib/use-my-academics";

const KIND_ICONS = {
  "Lecture notes": FileText,
  Slides: Presentation,
  "Past questions": FileQuestion,
  Assignment: ClipboardList,
  Template: FileText,
};

const REPORT_REASONS = [
  "Wrong or outdated information",
  "Incomplete or unreadable file",
  "Wrong course or session",
  "Inappropriate content",
  "Other",
];

// Calls backend for a temporary download link when an actual file is attached.
async function handleDownload(m, onNotice) {
  if (!m.fileKey) {
    onNotice?.(`"${m.title}" is queued for file upload by your College Association.`);
    return;
  }
  const res = await apiRequest(`/academics/materials/${m.id}/download/`, { auth: false });
  if (res.ok && res.data?.download_url) {
    window.open(res.data.download_url, "_blank", "noopener,noreferrer");
    return;
  }
  onNotice?.("Couldn't download this file right now. Check your connection and try again.");
}

function Chip({ active, onClick, children }) {
  return (
    <FilterChip active={active} onClick={onClick}>
      {children}
    </FilterChip>
  );
}

export default function CourseMaterialsPage() {
  const { courseMaterials, ensureMaterialsLoaded } = useAdminStore();
  const { college, department, level, registeredCourses } = useMyAcademics();

  useEffect(() => {
    ensureMaterialsLoaded();
  }, [ensureMaterialsLoaded]);
  const [scopeChoice, setScopeChoice] = useState(null);
  const [selectedLevel, setSelectedLevel] = useState("All levels");
  const [session, setSession] = useState("All sessions");
  const [kind, setKind] = useState("All types");
  const [query, setQuery] = useState("");
  const [downloadNotice, setDownloadNotice] = useState("");

  const myCodes = registeredCourses.map((c) => c.code);
  const mine = courseMaterials.filter((m) =>
    materialMatchesScope(m, { college, department, level, registeredCourseCodes: myCodes })
  );
  // Default to "my courses" when there is something there; otherwise show
  // everything so the page is never an empty dead end.
  const scope = scopeChoice ?? (mine.length > 0 ? "mine" : "all");
  const pool = scope === "mine" ? mine : courseMaterials;

  const sessions = ["All sessions", ...[...new Set(courseMaterials.map((m) => m.session))].sort().reverse()];
  const q = query.trim().toLowerCase();

  const visible = pool.filter(
    (m) =>
      (selectedLevel === "All levels" || !m.level || m.level === selectedLevel) &&
      (session === "All sessions" || m.session === session) &&
      (kind === "All types" || m.kind === kind) &&
      (!q ||
        [m.title, m.courseCode, m.courseTitle, m.kind, m.department, m.level]
          .filter(Boolean)
          .some((f) => f.toLowerCase().includes(q)))
  );

  // Group by course so a student sees "AEC 301" once, with its files under it.
  const groups = [];
  for (const m of visible) {
    let g = groups.find((x) => x.code === m.courseCode);
    if (!g) {
      g = { code: m.courseCode, title: m.courseTitle, items: [] };
      groups.push(g);
    }
    g.items.push(m);
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Academics"
        title="Course materials"
        subtitle="Notes, slides and past questions, kept per course so they stay available for every new set"
      />

      <div className="flex flex-col gap-5 p-4 lg:p-6">
        <Link
          href="/academics"
          className="flex w-fit items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Academics
        </Link>

        <div className="flex flex-col gap-3 card p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by course code or title"
              aria-label="Search course materials"
              className="w-full rounded-full border border-line bg-bg py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-none"
            />
          </div>

          <div className="scroll-row flex gap-2 overflow-x-auto">
            <Chip active={scope === "mine"} onClick={() => setScopeChoice("mine")}>
              My courses
            </Chip>
            <Chip active={scope === "all"} onClick={() => setScopeChoice("all")}>
              All courses
            </Chip>
            <span className="mx-1 w-px shrink-0 bg-line" />
            {sessions.map((s) => (
              <Chip key={s} active={session === s} onClick={() => setSession(s)}>
                {s}
              </Chip>
            ))}
          </div>

          <div className="scroll-row flex gap-2 overflow-x-auto">
            {["All levels", ...levels].map((lvl) => (
              <Chip key={lvl} active={selectedLevel === lvl} onClick={() => setSelectedLevel(lvl)}>
                {lvl}
              </Chip>
            ))}
          </div>

          <div className="scroll-row flex gap-2 overflow-x-auto">
            {["All types", ...MATERIAL_KINDS].map((k) => (
              <Chip key={k} active={kind === k} onClick={() => setKind(k)}>
                {k}
              </Chip>
            ))}
          </div>
        </div>

        {downloadNotice && (
          <p role="status" className="rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-medium text-ink-soft">
            {downloadNotice}
          </p>
        )}

        {mine.length === 0 && (
          <p className="rounded-xl bg-brand-50 px-4 py-2.5 text-xs text-brand-700">
            {scope === "mine"
              ? `Nothing is published for ${level} ${department} yet.`
              : `No courses or materials are published for ${level} ${department} yet, so you are seeing all materials.`}
          </p>
        )}

        {groups.map((g) => (
          <section key={g.code} className="card p-5">
            <h2 className="mb-3 font-display text-base font-semibold text-ink">
              {g.code}: {g.title}
            </h2>

            <ul className="flex flex-col divide-y divide-line">
              {g.items.map((m) => {
                const Icon = KIND_ICONS[m.kind] ?? FileText;
                return (
                  <li key={m.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-bg text-brand-600">
                      <Icon className="h-5 w-5" strokeWidth={1.75} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink">{m.title}</p>
                      <p className="text-xs text-ink-faint">
                        {(m.department || m.level) ? `${formatScopeLabel(m.department, m.level)} · ` : ""}
                        {m.kind}, {m.session}, {m.format} {m.size}
                      </p>
                      <p
                        className={`mt-0.5 flex items-center gap-1 text-xs ${
                          m.verified ? "text-brand-700" : "text-ink-faint"
                        }`}
                      >
                        {m.verified ? (
                          <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <ShieldQuestion className="h-3.5 w-3.5 shrink-0" />
                        )}
                        {m.verified ? "Verified" : "Not yet verified"}, from {m.uploadedBy}{m.uploadedBy.toLowerCase().includes(m.uploaderRole.toLowerCase()) ? "" : ` (${m.uploaderRole})`}, {m.addedAt}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 sm:flex-col sm:items-end sm:gap-1.5">
                      {m.fileKey ? (
                        <button
                          onClick={() => handleDownload(m, setDownloadNotice)}
                          className="flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700"
                        >
                          <Download className="h-3.5 w-3.5" /> Download
                        </button>
                      ) : (
                        <span className="rounded-full border border-line bg-bg px-3.5 py-1.5 text-xs font-medium text-ink-faint">
                          Coming soon
                        </span>
                      )}
                      <ReportButton target={`Material: ${m.courseCode} ${m.title}`} reasons={REPORT_REASONS} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        {groups.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <FolderOpen className="h-8 w-8 text-ink-faint" />
            <p className="text-sm text-ink-soft">No materials match these filters.</p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
