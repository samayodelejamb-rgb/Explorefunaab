// The pill used for every filter row (categories, sessions, types).
export function FilterChip({ active, onClick, icon: Icon, children }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
        active
          ? "border-brand-400/60 bg-brand-600 text-white shadow-sm"
          : "border-line bg-surface/90 text-ink-soft shadow-xs backdrop-blur-md hover:border-brand-300 hover:text-brand-700"
      }`}
    >
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {children}
    </button>
  );
}
