"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Package,
  Store,
  ArrowRight,
  BadgeCheck,
  MapPin,
  Phone,
  Clock,
  Power,
  Plus,
  ShoppingBag,
} from "lucide-react";
import { BusinessShell } from "@/components/business/business-shell";
import { PageHeader } from "@/components/page-header";
import { SectionHeader } from "@/components/home/section-header";
import { Photo } from "@/components/photo";
import { formatNaira, useBusinessPortal } from "@/lib/business-portal-context";
import { resolveBusinessImage, resolveProductImage } from "@/lib/media-utils";

function BusinessDashboardContent() {
  const { business, products, loading, error, reload, updateBusiness } = useBusinessPortal();
  const [togglingOpen, setTogglingOpen] = useState(false);
  const [actionError, setActionError] = useState(null);

  async function handleToggleOpen() {
    if (!business) return;
    setTogglingOpen(true);
    setActionError(null);
    try {
      await updateBusiness({ is_open: !business.is_open });
    } catch (err) {
      setActionError(err?.message || "Could not update open status.");
    } finally {
      setTogglingOpen(false);
    }
  }

  const availableProducts = products.filter((p) => p.is_available);
  const lowStockProducts = products.filter((p) => p.is_available && p.stock_quantity <= 5);
  const recentProducts = products.slice(0, 5);

  return (
    <>
      <PageHeader
        eyebrow="Vendor Workspace"
        title={business ? `Welcome back, ${business.name}` : "Business Dashboard"}
        subtitle={business ? `${business.category} · ${business.location}` : "Manage your storefront and products"}
      >
        {business && (
          <button
            type="button"
            disabled={togglingOpen}
            onClick={handleToggleOpen}
            className={`flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition disabled:opacity-60 ${
              business.is_open
                ? "border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100"
                : "border-line bg-surface text-ink-soft hover:border-brand-300"
            }`}
          >
            <Power className="h-4 w-4" />
            {togglingOpen
              ? "Updating…"
              : business.is_open
                ? "Store Open (Tap to Close)"
                : "Store Closed (Tap to Open)"}
          </button>
        )}
      </PageHeader>

      <div className="flex flex-col gap-6 p-4 lg:p-6">
        {(error || actionError) && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl bg-tagred-bg px-4 py-3 text-sm text-tagred-text">
            <span>{actionError || error}</span>
            {error && (
              <button
                type="button"
                onClick={reload}
                className="shrink-0 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-ink"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {loading && !business ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-2xl border border-line bg-surface p-4" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="card p-4">
                <p className="text-xs text-ink-faint">Total Products</p>
                <p className="mt-1 text-2xl font-semibold text-ink">{products.length}</p>
                <p className="mt-0.5 text-xs text-ink-faint">Items in catalog</p>
              </div>
              <div className="card p-4">
                <p className="text-xs text-ink-faint">Live on Marketplace</p>
                <p className="mt-1 text-2xl font-semibold text-brand-700">{availableProducts.length}</p>
                <p className="mt-0.5 text-xs text-ink-faint">Visible to students</p>
              </div>
              <div className="card p-4">
                <p className="text-xs text-ink-faint">Low Stock (≤ 5)</p>
                <p className="mt-1 text-2xl font-semibold text-ink">{lowStockProducts.length}</p>
                <p className="mt-0.5 text-xs text-ink-faint">Need restocking</p>
              </div>
              <div className="card p-4">
                <p className="text-xs text-ink-faint">Storefront Status</p>
                <p className="mt-1 text-xl font-semibold text-ink">{business?.is_open ? "Open now" : "Closed"}</p>
                <p className="mt-0.5 truncate text-xs text-ink-faint">{business?.hours || "Set hours in profile"}</p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
              <section className="card flex flex-col p-5">
                <SectionHeader
                  icon={Package}
                  title="Your Products & Menu"
                  subtitle={`${availableProducts.length} active item${availableProducts.length === 1 ? "" : "s"}`}
                  viewAllHref="/business/products"
                />

                {recentProducts.length > 0 ? (
                  <div className="flex flex-col divide-y divide-line">
                    {recentProducts.map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="flex min-w-0 items-center gap-3">
                          <Photo
                            src={resolveProductImage(p, resolveBusinessImage(business), business?.category)}
                            alt={p.name}
                            icon={ShoppingBag}
                            compact
                            className="h-11 w-11 shrink-0 rounded-xl bg-bg"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">{p.name}</p>
                            <p className="truncate text-xs text-ink-faint">
                              {p.category || "General"} · {p.stock_quantity} in stock
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-semibold text-ink">{formatNaira(p.price_kobo)}</p>
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              p.is_available ? "bg-brand-50 text-brand-700" : "bg-tagred-bg text-tagred-text"
                            }`}
                          >
                            {p.is_available ? "Available" : "Paused"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="my-auto flex flex-col items-center gap-2 py-8 text-center">
                    <Package className="h-8 w-8 text-ink-faint" />
                    <p className="text-sm font-medium text-ink">No products added yet</p>
                    <p className="max-w-xs text-xs text-ink-faint">
                      Add your menu items or services so FUNAAB students can browse them on the Marketplace.
                    </p>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-2 pt-2">
                  <Link
                    href="/business/products"
                    className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    <Plus className="h-4 w-4" /> Add or Manage Products
                  </Link>
                </div>
              </section>

              <section className="card flex flex-col p-5">
                <SectionHeader
                  icon={Store}
                  title="Student Storefront Preview"
                  subtitle="How your store appears on /marketplace"
                />

                {business && (
                  <div className="flex flex-1 flex-col gap-4">
                    <article className="overflow-hidden rounded-2xl border border-line bg-bg/50">
                      <div className="relative">
                        <Photo
                          src={resolveBusinessImage(business)}
                          alt={business.name}
                          icon={Store}
                          className="h-40 w-full"
                          scrim="bg-gradient-to-t from-black/35 via-transparent to-transparent"
                        />
                        {business.verified && (
                          <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-full border border-line bg-surface/90 px-2.5 py-1 text-[11px] font-bold text-brand-700 shadow-sm backdrop-blur-md">
                            <BadgeCheck className="h-3.5 w-3.5" /> Verified
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col gap-2 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-semibold text-ink">{business.name}</h3>
                            <p className="text-xs text-ink-faint">{business.category}</p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              business.is_open ? "bg-brand-50 text-brand-700" : "bg-tagred-bg text-tagred-text"
                            }`}
                          >
                            {business.is_open ? "Open" : "Closed"}
                          </span>
                        </div>
                        {business.description && (
                          <p className="text-xs leading-relaxed text-ink-soft">{business.description}</p>
                        )}
                        <div className="mt-1 flex flex-col gap-1 text-xs text-ink-faint">
                          <span className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-brand-600" /> {business.location}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-brand-600" /> {business.hours}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-brand-600" /> {business.phone}
                          </span>
                        </div>
                      </div>
                    </article>

                    <Link
                      href="/business/profile"
                      className="mt-auto flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line py-2 text-sm font-medium text-ink-soft hover:border-brand-300 hover:text-brand-700"
                    >
                      Edit Store Profile &amp; Photo <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </>
  );
}

export default function BusinessDashboardPage() {
  return (
    <BusinessShell>
      <BusinessDashboardContent />
    </BusinessShell>
  );
}
