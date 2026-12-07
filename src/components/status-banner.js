import { AlertCircle, CheckCircle2 } from "lucide-react";

const TONE_STYLES = {
  error: "border-tagred-text/25 bg-tagred-bg text-tagred-text",
  success: "border-taggreen-text/25 bg-taggreen-bg text-taggreen-text",
};

/**
 * Unified dark/light theme-aware alert & status banner for page notices and API errors.
 */
export function StatusBanner({ tone = "error", children, action = null, className = "" }) {
  const Icon = tone === "success" ? CheckCircle2 : AlertCircle;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      aria-live={tone === "error" ? "assertive" : "polite"}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-medium ${TONE_STYLES[tone] ?? TONE_STYLES.error} ${className}`}
    >
      <span className="flex min-w-0 items-center gap-2">
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0">{children}</span>
      </span>
      {action}
    </div>
  );
}
