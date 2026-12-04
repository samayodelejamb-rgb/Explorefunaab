"use client";

import { useState } from "react";
import Link from "next/link";
import { ShoppingBag, Star, BadgeCheck } from "lucide-react";
import { SectionHeader } from "@/components/home/section-header";
import { Photo } from "@/components/photo";
import { ReportButton } from "@/components/report-button";
import { FEATURES } from "@/lib/features";

const TONES = ["brand", "amber", "violet", "rose"];

export function MarketplacePreview({ categories, items, loading = false }) {
  // "Student to Student" lives on the full Marketplace page; here we show businesses
  const tabs = ["All", ...categories.filter((c) => c !== "Student to Student")];
  const [active, setActive] = useState("All");
  const visible = active === "All" ? items.slice(0, 4) : items.filter((i) => i.category === active);

  return (
    <section className="rise rise-3">
      <SectionHeader
        icon={ShoppingBag}
        title="Marketplace"
        subtitle="Get what you need, from people around you"
        viewAllHref="/marketplace"
      />

      <div className="scroll-row mb-4 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((c) => (
          <button
            key={c}
            onClick={() => setActive(c)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              active === c
                ? "border-brand-600 bg-brand-600 text-white shadow-sm"
                : "border-line bg-surface text-ink-soft hover:border-brand-300 hover:text-brand-700"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
        {visible.map((item, i) => (
          <article key={item.id} className="card card-lift group flex flex-col overflow-hidden">
            <Photo
              src={item.image}
              alt={item.title}
              icon={ShoppingBag}
              tone={TONES[i % TONES.length]}
              sizes="240px"
              className="h-28"
              imgClassName="transition duration-500 group-hover:scale-105"
            />

            <div className="flex flex-1 flex-col gap-2 p-3.5">
              <div className="flex items-start justify-between gap-1.5">
                <h3 className="text-sm font-semibold leading-snug text-ink">{item.title}</h3>
                {item.verified && (
                  <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-label="Verified Business" />
                )}
              </div>
              <p className="text-xs text-ink-faint">
                {item.category}
                {item.productsCount > 0 ? ` · ${item.productsCount} items` : ""}
                {item.minPrice ? ` · From ${item.minPrice}` : ""}
              </p>

              {FEATURES.ratings && (
                <p className="flex items-center gap-1 text-xs text-ink-soft">
                  <Star className="h-3.5 w-3.5 fill-accent-500 text-accent-500" />
                  {item.rating} ({item.ratingCount})
                </p>
              )}

              {item.previewProducts?.length > 0 && (
                <ul className="flex flex-col gap-1 rounded-xl border border-line/70 bg-bg/70 px-2.5 py-2 text-[11px]">
                  {item.previewProducts.slice(0, 2).map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-2">
                      <span className="truncate text-ink-soft">{p.name}</span>
                      <span className="shrink-0 font-semibold text-brand-700">{p.price}</span>
                    </li>
                  ))}
                </ul>
              )}

              <p className="flex items-center gap-1.5 text-xs font-medium text-brand-700">
                <span className={`h-1.5 w-1.5 rounded-full ${item.status === "Open" ? "bg-emerald-500" : "bg-ink-faint"}`} />
                {item.status}
                <span className="font-normal text-ink-faint">{item.hours}</span>
              </p>

              <Link
                href={`/marketplace?store=${encodeURIComponent(item.id)}`}
                className="mt-auto flex w-full items-center justify-center rounded-xl bg-brand-600 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
              >
                {item.cta}
              </Link>
              <ReportButton target={`Business: ${item.title}`} className="self-end" />
            </div>
          </article>
        ))}

        {loading && items.length === 0 ? (
          <p className="col-span-full py-8 text-center text-sm text-ink-faint">Loading campus businesses…</p>
        ) : (
          visible.length === 0 && (
            <p className="col-span-full py-8 text-center text-sm text-ink-faint">Nothing listed under {active} yet.</p>
          )
        )}
      </div>
    </section>
  );
}
