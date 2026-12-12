"use client";

import { useState } from "react";
import {
  Sparkles,
  Send,
  Copy,
  Check,
  RefreshCw,
  MapPin,
  Clock3,
  AlertCircle,
  Undo2,
  SlidersHorizontal,
} from "lucide-react";
import { apiRequest, getAuthToken, invalidateCachedApi } from "@/lib/api";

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
  const head = update.course_code ? `*${update.course_code}* — ${statusLabel}` : statusLabel;

  const meta = [update.new_venue, update.new_time].filter(Boolean).join(" · ");
  const lines = [`📢 *[${cohort} Update]* ${head}`];
  if (meta) lines.push(`📍 ${meta}`);
  if (update.note) lines.push(`📝 ${update.note}`);
  lines.push(`🧭 Hall directions & full schedule: https://explorefunaab.vercel.app/academics`);
  return lines.join("\n");
}

export function ClassUpdateComposer({ college, department, level, onPublished, onDeleted }) {
  const [rawText, setRawText] = useState("");
  const [draft, setDraft] = useState(null);
  const [busyMode, setBusyMode] = useState(null); // "smart" | "review" | "publish" | null
  const [error, setError] = useState(null);
  const [publishedItem, setPublishedItem] = useState(null);
  const [copied, setCopied] = useState(false);

  async function publishPayload(payload) {
    const res = await apiRequest("/academics/class-updates/", {
      method: "POST",
      body: payload,
    });
    if (!res.ok || !res.data) {
      setError(res.error || "Could not publish class update.");
      return null;
    }
    invalidateCachedApi("/academics/class-updates");
    setPublishedItem(res.data);
    setDraft(null);
    setRawText("");
    setCopied(false);
    onPublished?.(res.data);
    return res.data;
  }

  async function runSmartParse({ forceReview = false } = {}) {
    if (!rawText.trim()) return;
    setBusyMode(forceReview ? "review" : "smart");
    setError(null);
    setPublishedItem(null);

    try {
      const token = await getAuthToken();
      const headers = { "Content-Type": "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch("/api/academics/smart-parse", {
        method: "POST",
        credentials: "include",
        headers,
        body: JSON.stringify({ raw_text: rawText.trim(), department, level }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || !data) {
        setBusyMode(null);
        setError(data?.error || "Could not format update. Try again.");
        return;
      }

      const candidate = {
        course_code: data.course_code || "",
        status_type: data.status_type || "notice",
        new_time: data.new_time || "",
        new_venue: data.new_venue || "",
        expiry_scope: data.expiry_scope || "today",
        note: data.note || rawText.trim(),
        raw_text: rawText.trim(),
        review_reason: data.review_reason || "",
      };

      if (!forceReview && !data.needs_review) {
        await publishPayload(candidate);
        setBusyMode(null);
        return;
      }

      setDraft(candidate);
      setBusyMode(null);
    } catch {
      setBusyMode(null);
      setError("Network error while formatting update. Check your connection.");
    }
  }

  async function handlePublishDraft() {
    if (!draft) return;
    setBusyMode("publish");
    setError(null);
    await publishPayload(draft);
    setBusyMode(null);
  }

  async function handleUndoPublished() {
    if (!publishedItem?.id) return;
    const target = publishedItem;
    const res = await apiRequest(`/academics/class-updates/${target.id}/`, { method: "DELETE" });
    if (res.ok) {
      invalidateCachedApi("/academics/class-updates");
      onDeleted?.(target.id);
      setPublishedItem(null);
      setRawText(target.raw_text || target.note || "");
      setDraft({
        course_code: target.course_code || "",
        status_type: target.status_type || "notice",
        new_time: target.new_time || "",
        new_venue: target.new_venue || "",
        expiry_scope: target.expiry_scope || "today",
        note: target.note || "",
        raw_text: target.raw_text || target.note || "",
        review_reason: "Adjust details and tap Publish Live Update.",
      });
    }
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

  const isBusy = busyMode !== null;

  return (
    <div className="rounded-2xl border border-brand-200 bg-surface p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <Sparkles className="h-4 w-4" />
        </span>
        <div>
          <h3 className="font-display text-sm font-semibold text-ink">
            Smart Class Update ({[level, department].filter(Boolean).join(" ") || college})
          </h3>
          <p className="text-xs text-ink-faint">
            Paste your WhatsApp message &amp; hit Smart Post — clear updates publish automatically; only ambiguous ones ask to confirm.
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSmartParse({ forceReview: false });
        }}
        className="mt-3 flex flex-col gap-2.5"
      >
        <textarea
          rows={2}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
              e.preventDefault();
              runSmartParse({ forceReview: false });
            }
          }}
          placeholder='e.g. "No CSC 305 today, lecturer travelling" or "CSC 305 moved to MP 01 at 2pm"'
          className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand-600 focus:outline-none"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={isBusy || !rawText.trim()}
            onClick={() => runSmartParse({ forceReview: true })}
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-faint hover:text-brand-700 disabled:opacity-40"
          >
            <SlidersHorizontal className="h-3 w-3" />
            {busyMode === "review" ? "Preparing..." : "Review first"}
          </button>
          <button
            type="submit"
            disabled={isBusy || !rawText.trim()}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-800 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-900 disabled:opacity-50"
          >
            {busyMode === "smart" ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {busyMode === "smart" ? "Posting..." : "Smart Post"}
          </button>
        </div>
      </form>

      {error && (
        <p className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-tagred-bg px-3 py-2 text-xs font-medium text-tagred-text">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {error}
        </p>
      )}

      {draft && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-bg p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
              Needs Quick Context Check
            </span>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="text-xs font-medium text-ink-faint hover:text-ink"
            >
              Discard
            </button>
          </div>
          {draft.review_reason && (
            <p className="mt-1 text-xs text-amber-800">{draft.review_reason}</p>
          )}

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
            Student Summary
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
              disabled={isBusy}
              onClick={handlePublishDraft}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {busyMode === "publish" ? "Publishing..." : "Publish Live Update"}
            </button>
          </div>
        </div>
      )}

      {publishedItem && (
        <div className="mt-3 flex flex-col gap-2 rounded-xl border border-brand-200 bg-brand-50/70 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 text-xs text-brand-900">
              <span className="font-semibold">Live for {publishedItem.level} {publishedItem.department}!</span>
              {publishedItem.course_code && (
                <span className="rounded-full bg-surface px-2 py-0.5 font-bold text-ink">
                  {publishedItem.course_code}
                </span>
              )}
              <span className="rounded-full bg-surface px-2 py-0.5 font-medium capitalize text-brand-800">
                {publishedItem.status_type}
              </span>
              {(publishedItem.new_venue || publishedItem.new_time) && (
                <span className="font-medium">
                  {[publishedItem.new_venue, publishedItem.new_time].filter(Boolean).join(" · ")}
                </span>
              )}
            </div>
            <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
              <button
                type="button"
                onClick={handleUndoPublished}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-soft hover:text-ink"
              >
                <Undo2 className="h-3 w-3" /> Edit / Undo
              </button>
              <button
                type="button"
                onClick={handleCopyWhatsApp}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-800 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-900"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied!" : "Copy WhatsApp Broadcast"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
