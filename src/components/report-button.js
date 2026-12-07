"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Flag, Check, X } from "lucide-react";
import { StatusBanner } from "@/components/status-banner";
import { useReports } from "@/lib/reports-context";

const REASONS = [
  "Scam or suspicious pricing",
  "Inappropriate content",
  "Duplicate or spam listing",
  "Misleading information",
  "Other",
];

// "Report" link + a centred dialog. The dialog is rendered into <body> so a
// card's overflow-hidden (or any stacking context) can never clip it, and it
// closes on Escape, on a click outside, or with the X.
export function ReportButton({ target, className = "", reasons = REASONS }) {
  const { fileReport } = useReports();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(reasons[0]);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const triggerRef = useRef(null);
  const firstRef = useRef(null);
  const timer = useRef(null);
  const id = useId();

  // "Event: TechFest 2026" -> "TechFest 2026"
  const label = target.includes(": ") ? target.split(": ").slice(1).join(": ") : target;

  function close() {
    clearTimeout(timer.current);
    setOpen(false);
    setSubmitted(false);
    setSubmitError("");
    triggerRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return undefined;
    function onKey(e) {
      if (e.key === "Escape") {
        clearTimeout(timer.current);
        setOpen(false);
        setSubmitted(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    firstRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    const result = await fileReport({ target, reason });
    setSubmitting(false);
    if (!result?.ok) {
      setSubmitError(result?.error || "Could not submit report.");
      return;
    }
    setSubmitted(true);
    timer.current = setTimeout(close, 1700);
  }

  return (
    <div className={className} onClick={(e) => e.stopPropagation()}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setReason(reasons[0]);
          setOpen(true);
        }}
        aria-label="Report"
        aria-haspopup="dialog"
        className="flex items-center gap-1 rounded text-xs font-medium text-ink-faint transition hover:text-red-600"
      >
        <Flag className="h-3.5 w-3.5" /> Report
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end justify-center bg-ink/45 p-4 backdrop-blur-[2px] sm:items-center"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${id}-title`}
              className="pop w-full max-w-md rounded-3xl bg-surface p-6 shadow-2xl"
            >
              {submitted ? (
                <div className="flex flex-col items-center gap-3 py-6 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-taggreen-bg text-taggreen-text">
                    <Check className="h-6 w-6" strokeWidth={2.5} />
                  </span>
                  <p id={`${id}-title`} className="font-display text-lg font-semibold text-ink">
                    Report sent
                  </p>
                  <p className="max-w-xs text-sm text-ink-soft">
                    Thanks for flagging this. Our team will take a look.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tagred-bg text-tagred-text">
                        <Flag className="h-5 w-5" />
                      </span>
                      <h2 id={`${id}-title`} className="font-display text-lg font-semibold text-ink">
                        Report this
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={close}
                      aria-label="Close"
                      className="-mr-2 -mt-1 rounded-full p-2 text-ink-faint transition hover:bg-bg hover:text-ink"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <p className="mt-3 text-sm text-ink-soft">
                    You&apos;re reporting <span className="font-semibold text-ink">{label}</span>. Why?
                  </p>

                  {submitError && (
                    <StatusBanner tone="error" className="mt-3 rounded-xl px-3 py-2">
                      {submitError}
                    </StatusBanner>
                  )}

                  <fieldset className="mt-4 flex flex-col gap-2">
                    <legend className="sr-only">Reason for the report</legend>
                    {reasons.map((r, i) => (
                      <label
                        key={r}
                        className="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-3.5 py-2.5 text-sm text-ink-soft transition hover:border-brand-300 has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50 has-[:checked]:font-medium has-[:checked]:text-ink"
                      >
                        <input
                          ref={i === 0 ? firstRef : undefined}
                          type="radio"
                          name={`${id}-reason`}
                          value={r}
                          checked={reason === r}
                          onChange={() => setReason(r)}
                          className="h-4 w-4 accent-[var(--color-brand-600)]"
                        />
                        {r}
                      </label>
                    ))}
                  </fieldset>

                  <div className="mt-6 flex gap-3">
                    <button
                      type="button"
                      onClick={close}
                      className="flex-1 rounded-full border border-line py-2.5 text-sm font-semibold text-ink-soft transition hover:bg-bg"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 rounded-full bg-red-600 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                    >
                      {submitting ? "Sending..." : "Send report"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
