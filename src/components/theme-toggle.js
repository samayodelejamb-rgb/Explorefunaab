"use client";

import { useSyncExternalStore } from "react";
import { Sun, Moon, Monitor, Sparkles } from "lucide-react";

const STORAGE_KEY = "color-scheme";
const LISTENERS = new Set();

function notifyListeners() {
  for (const listener of LISTENERS) listener();
}

function getSystemScheme() {
  if (typeof window === "undefined" || !window.matchMedia) return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function readStoredScheme() {
  if (typeof window === "undefined") return null;
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

function applyMetaScheme(scheme) {
  if (typeof document === "undefined") return;
  const value = scheme ?? "light dark";
  const metas = document.querySelectorAll('meta[name="color-scheme"]');
  if (metas.length === 0) {
    const meta = document.createElement("meta");
    meta.name = "color-scheme";
    meta.content = value;
    document.head.appendChild(meta);
    return;
  }
  metas.forEach((m) => m.setAttribute("content", value));
}

function persistScheme(scheme) {
  try {
    if (scheme === "light" || scheme === "dark") {
      window.localStorage.setItem(STORAGE_KEY, scheme);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage blocked (e.g. private browsing); meta update still applies theme.
  }
  applyMetaScheme(scheme);
  notifyListeners();
}

function subscribeTheme(callback) {
  LISTENERS.add(callback);
  const mql = window.matchMedia?.("(prefers-color-scheme: dark)");
  const onMediaChange = () => callback();
  const onStorage = (e) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      applyMetaScheme(readStoredScheme());
      callback();
    }
  };
  mql?.addEventListener?.("change", onMediaChange);
  window.addEventListener("storage", onStorage);
  return () => {
    LISTENERS.delete(callback);
    mql?.removeEventListener?.("change", onMediaChange);
    window.removeEventListener("storage", onStorage);
  };
}

function getThemeSnapshot() {
  const stored = readStoredScheme() ?? "system";
  const system = getSystemScheme();
  return `${stored}:${system}`;
}

function getServerThemeSnapshot() {
  return "system:light";
}

export function ThemeToggle({ variant = "compact", tone = "default", className = "" }) {
  const snapshot = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);
  const [storedMode, system] = snapshot.split(":");
  const stored = storedMode === "light" || storedMode === "dark" ? storedMode : null;
  const effective = stored ?? system;

  function handleTwoStateToggle() {
    const target = effective === "dark" ? "light" : "dark";
    // Return to "system" when the user picks the scheme that matches the OS.
    const nextStored = target === system ? null : target;
    persistScheme(nextStored);
  }

  function handleSelectMode(mode) {
    persistScheme(mode === "system" ? null : mode);
  }

  if (variant === "segmented") {
    const active = stored ?? "system";
    const options = [
      { id: "system", label: `System (${system === "dark" ? "Dark" : "Light"})`, icon: Monitor },
      { id: "light", label: "Light", icon: Sun },
      { id: "dark", label: "Dark Glossy", icon: Moon },
    ];
    return (
      <div
        role="group"
        aria-label="Color theme"
        className={`grid grid-cols-1 gap-2 sm:grid-cols-3 ${className}`}
      >
        {options.map(({ id, label, icon: Icon }) => {
          const isSelected = active === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleSelectMode(id)}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                isSelected
                  ? "border-brand-500 bg-brand-600 text-white shadow-sm"
                  : "border-line bg-bg/70 text-ink-soft hover:border-brand-300 hover:text-ink"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const isDarkChrome = tone === "dark-header";

  return (
    <button
      type="button"
      onClick={handleTwoStateToggle}
      aria-label={effective === "dark" ? "Switch to light mode" : "Switch to dark glossy mode"}
      title={effective === "dark" ? "Switch to Light mode" : "Switch to Dark Glossy mode"}
      className={`group inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-semibold transition ${
        isDarkChrome
          ? "border-white/20 bg-white/10 text-white hover:bg-white/20"
          : "border-line bg-surface/80 text-ink-soft shadow-xs backdrop-blur-md hover:border-brand-300 hover:text-ink"
      } ${className}`}
    >
      {/* Pre-hydration CSS visibility branching via .if-light / .if-dark */}
      <span className="if-light inline-flex items-center gap-1.5">
        <Moon className="h-3.5 w-3.5 text-brand-600 transition-transform group-hover:-rotate-12" />
        <span className="hidden sm:inline">Dark</span>
        <span className="sr-only">Switch to dark glossy mode</span>
      </span>
      <span className="if-dark inline-flex items-center gap-1.5">
        <Sun className="h-3.5 w-3.5 text-accent-400 transition-transform group-hover:rotate-45" />
        <span className="hidden sm:inline">Light</span>
        <Sparkles className="hidden h-3 w-3 text-accent-400/80 md:inline" aria-hidden="true" />
        <span className="sr-only">Switch to light mode</span>
      </span>
    </button>
  );
}
