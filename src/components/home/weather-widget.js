import { CloudSun, Droplets } from "lucide-react";

export function WeatherWidget({ weather }) {
  return (
    <div className="rise relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-5 text-white shadow-[var(--shadow-lift)]">
      <div aria-hidden="true" className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-accent-400/30 blur-2xl" />
      <div aria-hidden="true" className="absolute -bottom-10 -left-6 h-32 w-32 rounded-full bg-white/10 blur-xl" />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold">{weather.location}</p>
          <p className="text-xs text-white/70">{weather.condition}</p>
        </div>
        <CloudSun className="h-7 w-7 text-accent-400" strokeWidth={1.75} />
      </div>

      <p className="font-display relative mt-4 text-5xl font-semibold leading-none">{weather.tempC}°</p>

      <div className="relative mt-4 flex items-center justify-between border-t border-white/15 pt-3 text-xs text-white/80">
        <span>Feels like {weather.feelsLikeC}°</span>
        <span className="flex items-center gap-1">
          <Droplets className="h-3 w-3" /> H {weather.highC}° · L {weather.lowC}°
        </span>
      </div>
    </div>
  );
}
