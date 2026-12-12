"use client";

import { useMemo, useState } from "react";
import { Store, X, MapPin, Clock, MessageCircle, Globe, Package, Plus, Minus, Copy, Check } from "lucide-react";
import { FilterChip } from "@/components/filter-chip";
import { Photo } from "@/components/photo";
import { formatNaira } from "@/lib/business-portal-context";
import { buildWhatsAppUrl, resolveMediaImage, resolveProductImage } from "@/lib/media-utils";

function toProductSummary(p) {
  return {
    id: p.id,
    name: p.name,
    category: p.category || "",
    description: p.description || "",
    price_kobo: p.priceKobo ?? p.price_kobo ?? 0,
    stock_quantity: p.stockQuantity ?? p.stock_quantity ?? 0,
    image_url: p.imageUrl ?? p.image_url ?? "",
  };
}

/**
 * Interactive Storefront / Menu dialog showing business details, category-filtered
 * product items, and an itemized campus order inquiry bag.
 */
export function StorefrontModalContent({
  business,
  storeDetail,
  loadingStore,
  initialFocusProductId = null,
  seedBagWithFocus = false,
  onClose,
}) {
  const [storeCategory, setStoreCategory] = useState("All");
  const [orderBag, setOrderBag] = useState(() =>
    seedBagWithFocus && initialFocusProductId ? { [initialFocusProductId]: 1 } : {}
  );
  const [copiedOrder, setCopiedOrder] = useState(false);

  const shownName = storeDetail?.name || business?.title || "";
  const shownCategory = storeDetail?.category || business?.category || "";
  const shownDesc = storeDetail?.description || business?.description || "";
  const shownLocation = storeDetail?.location || business?.location || "";
  const shownPhone = storeDetail?.phone || business?.phone || "";
  const shownHours = storeDetail?.hours || business?.hours || "";
  const shownWebsite = storeDetail?.website || business?.website || "";
  const shownOpen = storeDetail ? storeDetail.is_open : business?.status === "Open";
  const shownImage = storeDetail
    ? resolveMediaImage(storeDetail.image_url, storeDetail.image_key, "vendors", shownName, shownCategory)
    : business?.image || resolveMediaImage("", "", "vendors", shownName, shownCategory);

  const shownProducts = useMemo(() => {
    if (storeDetail?.products) return storeDetail.products;
    if (business?.allCatalogProducts?.length) {
      return business.allCatalogProducts.map(toProductSummary);
    }
    if (business?.previewProducts?.length) {
      return business.previewProducts.map(toProductSummary);
    }
    return [];
  }, [storeDetail, business]);

  const storeItemCategories = useMemo(() => {
    const cats = Array.from(new Set(shownProducts.map((p) => p.category).filter(Boolean)));
    return cats.length > 1 ? ["All", ...cats] : [];
  }, [shownProducts]);

  const filteredProducts = useMemo(() => {
    if (storeCategory === "All" || storeItemCategories.length === 0) return shownProducts;
    return shownProducts.filter((p) => p.category === storeCategory);
  }, [shownProducts, storeCategory, storeItemCategories]);

  const bagEntries = useMemo(() => {
    const byId = new Map(shownProducts.map((p) => [String(p.id), p]));
    return Object.entries(orderBag)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const product = byId.get(String(id));
        if (!product) return null;
        return { product, qty, lineTotalKobo: (product.price_kobo || 0) * qty };
      })
      .filter(Boolean);
  }, [orderBag, shownProducts]);

  const bagCount = bagEntries.reduce((sum, entry) => sum + entry.qty, 0);
  const bagTotalKobo = bagEntries.reduce((sum, entry) => sum + entry.lineTotalKobo, 0);

  function adjustQty(productId, delta) {
    setCopiedOrder(false);
    setOrderBag((prev) => {
      const next = Math.max(0, (prev[productId] || 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  }

  function buildOrderText() {
    if (bagEntries.length === 0) return "";
    return [
      `Hello ${shownName}, I'd like to order from Explore FUNAAB:`,
      ...bagEntries.map((e) => `- ${e.qty}x ${e.product.name} (${formatNaira(e.lineTotalKobo)})`),
      `Estimated total: ${formatNaira(bagTotalKobo)}`,
    ].join("\n");
  }

  async function handleCopyOrder() {
    const orderText = buildOrderText();
    if (!orderText) return;
    try {
      await navigator.clipboard.writeText(orderText);
      setCopiedOrder(true);
      setTimeout(() => setCopiedOrder(false), 2500);
    } catch {
      setCopiedOrder(false);
    }
  }

  const vendorWhatsAppInfoUrl = buildWhatsAppUrl(
    shownPhone,
    `Hello ${shownName}, I found your business on Explore FUNAAB.`
  );
  const vendorWhatsAppOrderUrl = buildWhatsAppUrl(shownPhone, buildOrderText());

  return (
    <div className="flex max-h-[86dvh] flex-col">
      <div className="relative h-44 shrink-0">
        <Photo
          src={shownImage}
          alt={shownName}
          icon={Store}
          className="h-full w-full"
          scrim="bg-gradient-to-t from-black/65 via-black/20 to-transparent"
        />
        <button
          type="button"
          autoFocus
          aria-label="Close store dialog"
          onClick={onClose}
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-surface/95 text-ink shadow-sm hover:bg-surface"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2 text-white">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/85">{shownCategory}</span>
            <h1 id="store-dialog-title" className="font-display text-xl font-semibold leading-tight">
              {shownName}
            </h1>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              shownOpen ? "bg-emerald-500 text-white" : "bg-surface/90 text-ink"
            }`}
          >
            {shownOpen ? "Open" : "Closed"}
          </span>
        </div>
      </div>

      <div className="overflow-y-auto p-5">
        {shownDesc && <p className="mb-4 text-sm leading-relaxed text-ink-soft">{shownDesc}</p>}

        <div className="mb-5 grid grid-cols-1 gap-2 rounded-2xl border border-line bg-bg/70 p-3.5 text-xs text-ink-soft sm:grid-cols-2">
          {shownLocation && (
            <p className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" /> {shownLocation}
            </p>
          )}
          {shownHours && (
            <p className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" /> {shownHours}
            </p>
          )}
          {shownPhone && (
            <p className="flex items-center gap-2">
              <MessageCircle className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
              <a
                href={vendorWhatsAppInfoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-brand-700 hover:underline"
              >
                WhatsApp · {shownPhone}
              </a>
            </p>
          )}
          {shownWebsite && /^https?:\/\//i.test(shownWebsite) && (
            <p className="flex items-center gap-2">
              <Globe className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
              <a href={shownWebsite} target="_blank" rel="noopener noreferrer" className="truncate font-medium text-brand-700 hover:underline">
                {shownWebsite}
              </a>
            </p>
          )}
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-ink">Products &amp; Menu ({shownProducts.length})</h2>
          <span className="text-[11px] text-ink-faint">Tap + to build a quick order list</span>
        </div>

        {storeItemCategories.length > 0 && (
          <div className="scroll-row mb-3 flex gap-1.5 overflow-x-auto pb-1">
            {storeItemCategories.map((c) => (
              <FilterChip key={c} active={storeCategory === c} onClick={() => setStoreCategory(c)}>
                {c}
              </FilterChip>
            ))}
          </div>
        )}

        {loadingStore && shownProducts.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-faint">Loading items…</p>
        ) : filteredProducts.length > 0 ? (
          <div className="flex flex-col divide-y divide-line rounded-2xl border border-line">
            {filteredProducts.map((p) => {
              const qty = orderBag[p.id] || 0;
              const highlighted = String(initialFocusProductId) === String(p.id);
              return (
                <div
                  key={p.id}
                  className={`flex flex-wrap items-center justify-between gap-3 p-3.5 sm:flex-nowrap ${
                    highlighted ? "bg-brand-50/70" : ""
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Photo
                      src={resolveProductImage(p, shownImage, shownCategory)}
                      alt={p.name}
                      icon={Package}
                      compact
                      className="h-12 w-12 shrink-0 rounded-xl bg-bg"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{p.name}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-ink-faint">
                        {p.category && <span>{p.category}</span>}
                        {p.stock_quantity > 0 && <span>· {p.stock_quantity} available</span>}
                      </div>
                      {p.description && <p className="mt-0.5 line-clamp-2 text-xs text-ink-soft">{p.description}</p>}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-display text-sm font-semibold text-brand-700">{formatNaira(p.price_kobo)}</span>

                    {qty === 0 ? (
                      <button
                        type="button"
                        aria-label={`Add ${p.name} to order`}
                        onClick={() => adjustQty(p.id, 1)}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-brand-500/70 px-2.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </button>
                    ) : (
                      <div className="flex items-center gap-1 rounded-full border border-brand-500 bg-brand-600 px-1.5 py-0.5 text-xs font-bold text-white">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${p.name}`}
                          onClick={() => adjustQty(p.id, -1)}
                          className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/20"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-4 text-center">{qty}</span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${p.name}`}
                          onClick={() => adjustQty(p.id, 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white/20"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-line py-8 text-center text-sm text-ink-faint">
            No products listed yet — contact {shownName} directly using the phone details above.
          </p>
        )}
      </div>

      {bagCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-bg/95 px-5 py-3.5 backdrop-blur-md">
          <div>
            <p className="text-xs font-medium text-ink-soft">
              Order bag · {bagCount} item{bagCount === 1 ? "" : "s"}
            </p>
            <p className="font-display text-base font-bold text-brand-700">Total {formatNaira(bagTotalKobo)}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyOrder}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-brand-400"
            >
              {copiedOrder ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" /> Copied order
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Copy order list
                </>
              )}
            </button>
            {vendorWhatsAppOrderUrl && (
              <a
                href={vendorWhatsAppOrderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" /> WhatsApp vendor
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
