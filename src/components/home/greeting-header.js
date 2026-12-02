import { Search, Cloud } from "lucide-react";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function GreetingHeader({ student, weather }) {
  return (
    <div className="flex flex-col gap-4 border-b border-line bg-surface px-5 py-5 sm:flex-row sm:items-center sm:justify-between lg:px-8">
      <div>
        <h1 className="font-display text-xl font-semibold text-ink sm:text-2xl">
          {greeting()}, {student.firstName}
        </h1>
        <p className="mt-0.5 text-sm text-ink-soft">
          {student.level} · {student.department}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input
            type="search"
            placeholder="Search courses, events, listings…"
            className="w-full rounded-full border border-line bg-bg py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-faint focus:border-brand-500 focus:outline-none"
          />
        </div>

        <div className="flex shrink-0 items-center gap-2 rounded-full border border-line bg-bg px-3 py-2">
          <Cloud className="h-4 w-4 text-brand-600" />
          <span className="text-sm font-medium text-ink">{weather.tempC}°C</span>
          <span className="hidden text-xs text-ink-faint sm:inline">
            {weather.condition}
          </span>
        </div>
      </div>
    </div>
  );
}
