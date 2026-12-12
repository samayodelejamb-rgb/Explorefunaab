"use client";

import { useState } from "react";
import { Sparkles, Send, Copy, Check, RefreshCw, MapPin, Clock3, AlertCircle } from "lucide-react";
import { apiRequest, invalidateCachedApi } from "@/lib/api";

const STATUS_OPTIONS = [
  { id: "cancelled", label: "Cancelled", pill: "bg-tagred-bg text-tagred-text" },
  { id: "moved", label: "Moved Venue", pill: "bg-amber-50 text-amber-800" },
  { id: "rescheduled", label: "Rescheduled", pill: "bg-brand-50 text-brand-700" },
  { id: "notice", label: "Class Notice", pill: "bg-surface-2 text-ink-soft" },
];

const EXPIRY_OPTIONS = [
  { id: "today", label: "Today only" },
  { id: "tomorrow", label: "Through tomorrow" },
  { id: "this_week", label: "This week" },
];

function buildWhatsAppBroadcast({ level, department, update }) {
  const cohort = [level, department].filter(Boolean).join(" ").trim() || "Class";
  const statusLabel =
    STATUS_OPTIONS.find((s) => s.id === update.status_type)?.label || "Update";
  const parts = [];
  if (update.course_code) parts.push(`*${update.course_code}* — ${statusLabel}`);
  else parts.push(statusLabel);

  const meta = [update.new_venue, update.new_time].filter(Boolean).join(" · ");
  const lines = [`📢 *[${cohort} Update]* ${parts.join("")}`];
  if (meta) lines.push(`📍 ${meta}`);
  if (update.note) lines.push(`📝 ${update.note}`);
  lines.push(`🧭 Hall directions & full schedule: https://explorefunaab.vercel.app/academics`);
  return lines.join("\n");
}

export function ClassUpdateComposer({ college, department, level, onPublished }) {
  const [rawText, setRawText] = useState("");
  const [draft, setDraft] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState(null);
  const [publishedItem, setPublishedItem] = useState(null);
  const [copied, setCopied] = useState(false);

  async function handleParse(e) {
    e?.preventDefault?.();
    if (!rawText.trim()) return;
    setParsing(true);
    setError(null);
    setPublishedItem(null);

    const res = await apiRequest("/academics/class-updates/parse/", {
      method: "POST",
      body: { raw_text: rawText.trim() },
    });
    setParsing(false);

    if (!res.ok || !res.data) {
      setError(res.error || "Could not parse update. Try again.");
      return;
    }

    setDraft({
      course_code: res.data.course_code || "",
      status_type: res.data.status_type || "notice",
      new_time: res.data.new_time || "",
      new_venue: res.data.new_venue || "",
      expiry_scope: res.data.expiry_scope || "today",
      note: res.data.note || rawText.trim(),
      raw_text: rawText.trim(),
    });
  }

  async function handlePublish() {
    if (!draft) return;
    setPublishing(true);
    setError(null);

    const res = await apiRequest("/academics/class-updates/", {
      method: "POST",
      body: draft,
    });
    setPublishing(false);

    if (!res.ok || !res.data) {
      setError(res.error || "Could not publish class update.");
      return;
    }

    invalidateCachedApi("/academics/class-updates");
    setPublishedItem(res.data);
    setDraft(null);
    setRawText("");
    setCopied(false);
    onPublished?.(res.data);
  }

  async function handleCopyWhatsApp() {
    if (!publishedItem) return;
    const text = buildWhatsAppBroadcast({
      level: publishedItem.level || level,
      department: publishedItem.department || department,
      update: publishedItem,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked in some WebViews
    }
  }

  return (
    <div className="rounded-2xl border border-brand-200 bg-surface p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-display text-sm font-semibold text-ink">
              Quick Class Update ({[level, department].filter(Boolean).join(" ") || college})
            </h3>
            <p className="text-xs text-ink-faint">
              Paste your WhatsApp message — we format it into a live alert without changing your permanent timetable.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleParse} className="mt-3 flex flex-col gap-2.5">
        <textarea
          rows={2}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder='e.g. "Guys CSC 305 today moved to MP 01 at 2pm, bring your lab manual"'
          className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand-600 focus:outline-none"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-ink-faint">
            Auto-expires after Today, Tomorrow, or This Week.
          </span>
          <button
            type="submit"
            disabled={parsing || !rawText.trim()}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-800 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-900 disabled:opacity-50"
          >
            {parsing ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            {parsing ? "Formatting..." : "Preview Template"}
          </button>
        </div>
      </form>

      {error && (
        <p className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-tagred-bg px-3 py-2 text-xs font-medium text-tagred-text">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {error}
        </p>
      )}

      {draft && (
        <div className="mt-3 rounded-xl border border-line bg-bg p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-700">
              Confirm Preview (edit any field)
            </span>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="text-xs font-medium text-ink-faint hover:text-ink"
            >
              Discard
            </button>
          </div>

          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-medium text-ink-soft">
              Course Code
              <input
                type="text"
                value={draft.course_code}
                onChange={(e) => setDraft({ ...draft, course_code: e.target.value })}
                placeholder="e.g. CSC 305"
                className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-ink focus:border-brand-600 focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-ink-soft">
              Update Type
              <select
                value={draft.status_type}
                onChange={(e) => setDraft({ ...draft, status_type: e.target.value })}
                className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-ink focus:border-brand-600 focus:outline-none"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-ink-soft">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" /> New Venue (optional)
              </span>
              <input
                type="text"
                value={draft.new_venue}
                onChange={(e) => setDraft({ ...draft, new_venue: e.target.value })}
                placeholder="e.g. MP 01"
                className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-ink focus:border-brand-600 focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-ink-soft">
              <span className="inline-flex items-center gap-1">
                <Clock3 className="h-3 w-3" /> New Time (optional)
              </span>
              <input
                type="text"
                value={draft.new_time}
                onChange={(e) => setDraft({ ...draft, new_time: e.target.value })}
                placeholder="e.g. 2:00 PM"
                className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-ink focus:border-brand-600 focus:outline-none"
              />
            </label>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-ink-soft">Expires:</span>
            {EXPIRY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDraft({ ...draft, expiry_scope: opt.id })}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  draft.expiry_scope === opt.id
                    ? "bg-brand-800 text-white"
                    : "border border-line bg-surface text-ink-soft hover:border-brand-300"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="mt-2.5 flex flex-col gap-1 text-xs font-medium text-ink-soft">
            Student Note
            <textarea
              rows={2}
              value={draft.note}
              onChange={(e) => setDraft({ ...draft, note: e.target.value })}
              className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-ink focus:border-brand-600 focus:outline-none"
            />
          </label>

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              disabled={publishing}
              onClick={handlePublish}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {publishing ? "Publishing..." : "Publish Live Update"}
            </button>
          </div>
        </div>
      )}

      {publishedItem && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-200 bg-brand-50/70 px-3.5 py-2.5">
          <div className="text-xs text-brand-900">
            <span className="font-semibold">Live for your class!</span> Drop it in your WhatsApp group so everyone sees the link.
          </div>
          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-800 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-900"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied!" : "Copy WhatsApp Broadcast"}
          </button>
        </div>
      )}
    </div>
  );
}
