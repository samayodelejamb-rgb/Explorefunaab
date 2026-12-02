"use client";

import { useState } from "react";

// The marketplace CTA ("View Menu" / "View Products") — tap expands the
// business's mock menu inline, tap again hides. Used by the full
// marketplace page and Home's preview card grid, so it lives here once.
export function ExpandableMenuButton({ item }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {open && (
        <ul className="flex flex-col gap-1 rounded-lg bg-bg p-2 text-xs text-ink-soft">
          {item.menu.map((line) => (
            <li key={line} className="flex justify-between gap-2">
              <span>{line.split(" — ")[0]}</span>
              <span className="shrink-0 font-medium text-ink">{line.split(" — ")[1]}</span>
            </li>
          ))}
        </ul>
      )}
      <button
        onClick={() => setOpen((v) => !v)}
        className="mt-auto w-full rounded-lg bg-brand-600 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
      >
        {open ? "Hide" : item.cta}
      </button>
    </>
  );
}
