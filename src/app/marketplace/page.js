"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ShoppingBag,
  Star,
  Clock,
  BadgeCheck,
  Store,
  Users,
  X,
  MapPin,
  Phone,
  Globe,
  Package,
  Plus,
  Minus,
  Search,
  Copy,
  Check,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { FilterChip } from "@/components/filter-chip";
import { Photo } from "@/components/photo";
import { ReportButton } from "@/components/report-button";
import { PostStudentListingForm } from "@/components/marketplace/post-student-listing-form";
import { marketplaceCategories } from "@/lib/mock-data";
import { apiRequest, unwrapList } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { FEATURES } from "@/lib/features";
import { formatNaira } from "@/lib/business-portal-context";
import { mapApiBusiness, mapApiCatalogProduct, mapApiListing, resolveMediaImage } from "@/lib/media-utils";

const TONES = ["brand", "amber", "violet", "rose"];
const BUSINESS_CATEGORIES = ["All", ...marketplaceCategories.filter((c) => c !== "Student to Student")];

function initials(name) {
  return String(name || "ST")
    .replace(/[^A-Za-z ]/g, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

function attachLightDismiss(dialog) {
  if (!dialog || "closedBy" in HTMLDialogElement.prototype) return () => {};

  let pressedOutside = false;
  const isOutside = (e) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  const onDown = (e) => {
    pressedOutside = isOutside(e);
  };
  const onUp = (e) => {
    if (pressedOutside && isOutside(e)) dialog.close();
  };
  dialog.addEventListener("pointerdown", onDown);
  dialog.addEventListener("pointerup", onUp);
  return () => {
    dialog.removeEventListener("pointerdown", onDown);
    dialog.removeEventListener("pointerup", onUp);
  };
}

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

function MarketplaceContent() {
  const { session } = useAuth();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab");
  const initialStoreId = searchParams.get("store");

  const [mode, setMode] = useState(() =>
    initialTab === "student" ? "student" : initialTab === "products" ? "products" : "business"
  );
  const [category, setCategory] = useState(BUSINESS_CATEGORIES[0]);
  const [query, setQuery] = useState("");
  const [businesses, setBusinesses] = useState([]);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [contactOpenId, setContactOpenId] = useState(null);

  const dialogRef = useRef(null);
  const autoOpenedStoreRef = useRef("");
  const [activeBusiness, setActiveBusiness] = useState(null);
  const [storeDetail, setStoreDetail] = useState(null);
  const [loadingStore, setLoadingStore] = useState(false);
  const [storeCategory, setStoreCategory] = useState("All");
  const [highlightedProductId, setHighlightedProductId] = useState(null);
  const [orderBag, setOrderBag] = useState({});
  const [copiedOrder, setCopiedOrder] = useState(false);

  const postDialogRef = useRef(null);
  const [postDialogKey, setPostDialogKey] = useState(0);

  async function loadStoreDetail(item, focusProductId = null, seedBag = false) {
    setActiveBusiness(item);
    setStoreDetail(null);
    setStoreCategory("All");
    setHighlightedProductId(focusProductId);
    setOrderBag(seedBag && focusProductId ? { [focusProductId]: 1 } : {});
    setCopiedOrder(false);
    setLoadingStore(true);
    dialogRef.current?.showModal();

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(item.id));
    if (!isUuid) {
      setLoadingStore(false);
      return;
    }

    const res = await apiRequest(`/marketplace/businesses/${item.id}/`, { auth: false });
    if (res.ok && res.data) {
      setStoreDetail(res.data);
    }
    setLoadingStore(false);
  }

  useEffect(() => {
    let active = true;

    async function fetchCatalogPages() {
      const first = await apiRequest("/marketplace/products/?page_size=100", { auth: false });
      if (!first.ok) return { ok: false, items: [] };
      const all = [...unwrapList(first.data).map(mapApiCatalogProduct)];
      let nextUrl = first.data?.next || null;
      let pages = 1;
      while (nextUrl && pages < 4) {
        const match = String(nextUrl).match(/\/api\/v1(\/.*)$/);
        if (!match) break;
        const pageRes = await apiRequest(match[1], { auth: false });
        if (!pageRes.ok) break;
        all.push(...unwrapList(pageRes.data).map(mapApiCatalogProduct));
        nextUrl = pageRes.data?.next || null;
        pages += 1;
      }
      return { ok: true, items: all };
    }

    Promise.all([
      apiRequest("/marketplace/businesses/?page_size=50", { auth: false }),
      fetchCatalogPages(),
      apiRequest("/marketplace/listings/?page_size=50", { auth: false }),
    ]).then(async ([bizRes, prodRes, listRes]) => {
      if (!active) return;

      const bizRows = bizRes.ok ? unwrapList(bizRes.data).map(mapApiBusiness) : [];
      if (bizRes.ok) setBusinesses(bizRows);
      if (prodRes.ok) setCatalogProducts(prodRes.items);
      if (listRes.ok) setListings(unwrapList(listRes.data).map(mapApiListing));
      if (!bizRes.ok && !prodRes.ok && !listRes.ok) {
        setLoadError("Could not reach the Explore FUNAAB API server.");
      }
      setLoading(false);

      if (initialStoreId && autoOpenedStoreRef.current !== initialStoreId) {
        autoOpenedStoreRef.current = initialStoreId;
        const match = bizRows.find((b) => String(b.id) === String(initialStoreId));
        if (match) {
          await loadStoreDetail(match);
        } else {
          const detailRes = await apiRequest(`/marketplace/businesses/${initialStoreId}/`, { auth: false });
          if (active && detailRes.ok && detailRes.data) {
            const mapped = mapApiBusiness(detailRes.data);
            setActiveBusiness(mapped);
            setStoreDetail(detailRes.data);
            setStoreCategory("All");
            setHighlightedProductId(null);
            setOrderBag({});
            setCopiedOrder(false);
            setLoadingStore(false);
            dialogRef.current?.showModal();
          }
        }
      }
    });

    return () => {
      active = false;
    };
  }, [initialStoreId]);

  useEffect(() => {
    const detachStore = attachLightDismiss(dialogRef.current);
    const detachPost = attachLightDismiss(postDialogRef.current);
    return () => {
      detachStore();
      detachPost();
    };
  }, []);

  function openPostDialog() {
    setPostDialogKey((k) => k + 1);
    postDialogRef.current?.showModal();
  }

  const productsByBusinessId = useMemo(() => {
    const map = new Map();
    for (const p of catalogProducts) {
      if (!map.has(p.businessId)) map.set(p.businessId, []);
      map.get(p.businessId).push(p);
    }
    return map;
  }, [catalogProducts]);

  const enrichedBusinesses = useMemo(
    () =>
      businesses.map((biz) => {
        const fromCatalog = productsByBusinessId.get(biz.id);
        const items =
          biz.previewProducts?.length > 0
            ? biz.previewProducts
            : fromCatalog?.slice(0, 4).map((p) => ({
                id: p.id,
                name: p.name,
                category: p.category,
                description: p.description,
                priceKobo: p.priceKobo,
                price: p.price,
                stockQuantity: p.stockQuantity,
                imageUrl: p.imageUrl,
              })) ?? [];
        const minPrice =
          biz.minPrice ||
          (fromCatalog?.length
            ? formatNaira(Math.min(...fromCatalog.map((p) => p.priceKobo)))
            : "");
        const count = Math.max(biz.productsCount || 0, fromCatalog?.length || 0, items.length);
        return {
          ...biz,
          previewProducts: items,
          allCatalogProducts: fromCatalog ?? [],
          minPrice,
          productsCount: count,
        };
      }),
    [businesses, productsByBusinessId]
  );

  const normalizedQuery = query.trim().toLowerCase();

  const visibleBusinesses = useMemo(() => {
    return enrichedBusinesses.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (!normalizedQuery) return true;
      const inStore = [item.title, item.category, item.location, item.description].some(
        (field) => field && field.toLowerCase().includes(normalizedQuery)
      );
      if (inStore) return true;
      const pool = item.allCatalogProducts.length > 0 ? item.allCatalogProducts : item.previewProducts;
      return pool.some((p) =>
        [p.name, p.category, p.description].some((field) => field && field.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [enrichedBusinesses, category, normalizedQuery]);

  const visibleProducts = useMemo(() => {
    return catalogProducts.filter((p) => {
      if (category !== "All" && p.businessCategory !== category) return false;
      if (!normalizedQuery) return true;
      return [p.name, p.category, p.description, p.businessName, p.businessLocation, p.businessCategory].some(
        (field) => field && field.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [catalogProducts, category, normalizedQuery]);

  const shownName = storeDetail?.name || activeBusiness?.title || "";
  const shownCategory = storeDetail?.category || activeBusiness?.category || "";
  const shownDesc = storeDetail?.description || activeBusiness?.description || "";
  const shownLocation = storeDetail?.location || activeBusiness?.location || "";
  const shownPhone = storeDetail?.phone || activeBusiness?.phone || "";
  const shownHours = storeDetail?.hours || activeBusiness?.hours || "";
  const shownWebsite = storeDetail?.website || activeBusiness?.website || "";
  const shownOpen = storeDetail ? storeDetail.is_open : activeBusiness?.status === "Open";
  const shownImage =
    resolveMediaImage(storeDetail?.image_url, storeDetail?.image_key, "vendors", shownName) || activeBusiness?.image;

  const shownProducts = useMemo(() => {
    if (storeDetail?.products) return storeDetail.products;
    if (activeBusiness?.allCatalogProducts?.length) {
      return activeBusiness.allCatalogProducts.map(toProductSummary);
    }
    if (activeBusiness?.previewProducts?.length) {
      return activeBusiness.previewProducts.map(toProductSummary);
    }
    return [];
  }, [storeDetail, activeBusiness]);

  const storeItemCategories = useMemo(() => {
    const cats = Array.from(new Set(shownProducts.map((p) => p.category).filter(Boolean)));
    return cats.length > 1 ? ["All", ...cats] : [];
  }, [shownProducts]);

  const filteredModalProducts = useMemo(() => {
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

  async function handleCopyOrder() {
    if (bagEntries.length === 0) return;
    const lines = [
      `Order inquiry for ${shownName}:`,
      ...bagEntries.map((e) => `- ${e.qty}x ${e.product.name} (${formatNaira(e.lineTotalKobo)})`),
      `Estimated total: ${formatNaira(bagTotalKobo)}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedOrder(true);
      setTimeout(() => setCopiedOrder(false), 2500);
    } catch {
      setCopiedOrder(false);
    }
  }

  function handleProductStoreOpen(catalogProduct) {
    const existing = enrichedBusinesses.find((b) => String(b.id) === String(catalogProduct.businessId));
    const targetBiz =
      existing ||
      ({
        id: catalogProduct.businessId,
        title: catalogProduct.businessName,
        category: catalogProduct.businessCategory,
        description: "",
        location: catalogProduct.businessLocation,
        phone: catalogProduct.businessPhone,
        website: "",
        status: catalogProduct.businessIsOpen ? "Open" : "Closed",
        hours: catalogProduct.businessHours || "Opens 8:00 AM",
        cta: catalogProduct.businessCategory === "Food" ? "View Menu" : "View Products",
        verified: catalogProduct.businessVerified,
        image: catalogProduct.businessImage,
        allCatalogProducts: productsByBusinessId.get(catalogProduct.businessId) ?? [],
        previewProducts: [],
      });
    loadStoreDetail(targetBiz, catalogProduct.id, true);
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Buy and sell"
        title="Marketplace"
        subtitle="FUNAAB stores, menus, daily essentials, and peer-to-peer student listings"
      >
        <div
          role="tablist"
          aria-label="Marketplace views"
          className="scroll-row flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1 shadow-[var(--shadow-card)]"
        >
          {[
            { id: "business", label: "Businesses", count: businesses.length, icon: Store },
            { id: "products", label: "Products & Menu", count: catalogProducts.length, icon: Package },
            { id: "student", label: "Student listings", count: listings.length, icon: Users },
          ].map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                id={`tab-${m.id}`}
                aria-selected={active}
                onClick={() => setMode(m.id)}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? "border-brand-500 bg-brand-600 text-white shadow-sm"
                    : "border-transparent text-ink-soft hover:text-ink"
                }`}
              >
                <m.icon className="h-4 w-4 shrink-0" />
                <span>{m.label}</span>
                {m.count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? "bg-white/20 text-white" : "bg-bg text-ink-faint"
                    }`}
                  >
                    {m.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </PageHeader>

      <div className="flex flex-col gap-6 p-4 lg:p-6">
        {loadError && (
          <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
            {loadError}
          </p>
        )}

        {mode !== "student" ? (
          <div role="tabpanel" aria-labelledby={mode === "business" ? "tab-business" : "tab-products"} className="flex flex-col gap-5">
            {/* Search & Category filters */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="scroll-row flex gap-2 overflow-x-auto pb-1">
                {BUSINESS_CATEGORIES.map((c) => (
                  <FilterChip key={c} active={category === c} onClick={() => setCategory(c)}>
                    {c}
                  </FilterChip>
                ))}
              </div>

              <div className="relative w-full lg:max-w-xs">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Filter businesses and products"
                  placeholder="Search Delightsome, jollof, lab coat..."
                  className="w-full rounded-full border border-line bg-surface py-2.5 pl-10 pr-4 text-sm text-ink shadow-xs transition placeholder:text-ink-faint focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200/60"
                />
              </div>
            </div>

            {!loading && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-faint">
                <p>
                  {mode === "business"
                    ? `Showing ${visibleBusinesses.length} store${visibleBusinesses.length === 1 ? "" : "s"} around FUNAAB`
                    : `Showing ${visibleProducts.length} product${visibleProducts.length === 1 ? "" : "s"} across verified campus vendors`}
                </p>
                {mode === "business" && catalogProducts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMode("products")}
                    className="font-semibold text-brand-700 hover:underline"
                  >
                    Browse all {catalogProducts.length} items directly →
                  </button>
                )}
              </div>
            )}

            {mode === "business" ? (
              loading && businesses.length === 0 ? (
                <p className="py-12 text-center text-sm text-ink-faint">Loading FUNAAB campus businesses…</p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5 xl:grid-cols-3">
                  {visibleBusinesses.map((item, i) => {
                    const remainingCount = Math.max(0, (item.productsCount || 0) - Math.min(item.previewProducts.length, 3));
                    return (
                      <article key={item.id} className={`rise rise-${Math.min(i + 1, 4)} card card-lift group flex flex-col overflow-hidden`}>
                        <div className="relative">
                          <Photo
                            src={item.image}
                            alt={item.title}
                            icon={ShoppingBag}
                            tone={TONES[i % TONES.length]}
                            sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
                            className="h-36"
                            imgClassName="transition duration-500 motion-safe:group-hover:scale-105"
                            scrim="bg-gradient-to-t from-black/45 via-black/10 to-transparent"
                          />
                          {item.verified && (
                            <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-full border border-line bg-surface/90 px-2.5 py-1 text-[10px] font-bold text-brand-700 shadow-sm backdrop-blur-md">
                              <BadgeCheck className="h-3 w-3" /> Verified
                            </span>
                          )}
                          <span
                            className={`absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-sm backdrop-blur-md ${
                              item.status === "Open"
                                ? "bg-emerald-950/85 text-emerald-200"
                                : "bg-surface/90 text-ink"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${item.status === "Open" ? "bg-emerald-400" : "bg-ink-faint"}`}
                              aria-hidden="true"
                            />
                            {item.status} · {item.hours}
                          </span>
                        </div>

                        <div className="flex flex-1 flex-col gap-3 p-4">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-display text-base font-semibold leading-snug text-ink">{item.title}</h3>
                              <span className="shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                                {item.category}
                              </span>
                            </div>

                            {item.location && (
                              <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-soft">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                                <span className="truncate">{item.location}</span>
                              </p>
                            )}

                            <p className="mt-1.5 text-xs font-semibold text-brand-700">
                              {item.productsCount > 0
                                ? `${item.productsCount} item${item.productsCount === 1 ? "" : "s"}${item.minPrice ? ` · From ${item.minPrice}` : ""}`
                                : item.description || "Storefront directory listing"}
                            </p>
                          </div>

                          {FEATURES.ratings && (
                            <p className="flex items-center gap-1 text-xs text-ink-soft">
                              <Star className="h-3.5 w-3.5 fill-accent-500 text-accent-500" />
                              {item.rating} ({item.ratingCount})
                            </p>
                          )}

                          {/* Embedded Menu / Product Previews on every store card */}
                          {item.previewProducts.length > 0 ? (
                            <div className="rounded-xl border border-line/80 bg-bg/70 p-2.5">
                              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-faint">
                                {item.category === "Food" ? "Featured Menu" : "Popular Products"}
                              </p>
                              <ul className="flex flex-col divide-y divide-line/60">
                                {item.previewProducts.slice(0, 3).map((prod) => (
                                  <li key={prod.id} className="flex items-center justify-between gap-2 py-1.5 first:pt-0 last:pb-0 text-xs">
                                    <span className="truncate font-medium text-ink">{prod.name}</span>
                                    <span className="shrink-0 font-semibold text-brand-700">{prod.price}</span>
                                  </li>
                                ))}
                              </ul>
                              {remainingCount > 0 && (
                                <p className="mt-1.5 text-[11px] font-medium text-ink-faint">
                                  +{remainingCount} more item{remainingCount === 1 ? "" : "s"} in store
                                </p>
                              )}
                            </div>
                          ) : (
                            <p className="rounded-xl border border-dashed border-line/80 px-3 py-2.5 text-xs text-ink-faint">
                              Storefront contact active — tap below to view store info.
                            </p>
                          )}

                          <div className="mt-auto flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => loadStoreDetail(item)}
                              className="min-h-10 flex-1 rounded-xl bg-brand-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-700"
                            >
                              {item.productsCount > 0 ? `${item.cta} (${item.productsCount})` : item.cta}
                            </button>
                            <ReportButton target={`Business: ${item.title}`} />
                          </div>
                        </div>
                      </article>
                    );
                  })}

                  {visibleBusinesses.length === 0 && (
                    <p className="col-span-full rounded-2xl border border-dashed border-line py-12 text-center text-sm text-ink-faint">
                      No businesses match {normalizedQuery ? `"${query}"` : category}.
                    </p>
                  )}
                </div>
              )
            ) : loading && catalogProducts.length === 0 ? (
              <p className="py-12 text-center text-sm text-ink-faint">Loading FUNAAB campus products…</p>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5 xl:grid-cols-4">
                {visibleProducts.map((product, i) => (
                  <article key={product.id} className={`rise rise-${Math.min(i + 1, 4)} card card-lift group flex flex-col overflow-hidden`}>
                    <div className="relative">
                      <Photo
                        src={product.imageUrl}
                        alt={product.name}
                        icon={ShoppingBag}
                        tone={TONES[i % TONES.length]}
                        sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
                        className="h-32"
                        imgClassName="transition duration-500 motion-safe:group-hover:scale-105"
                        scrim="bg-gradient-to-t from-black/40 via-transparent to-transparent"
                      />
                      <span className="absolute bottom-2.5 left-2.5 rounded-full border border-line bg-surface/95 px-2.5 py-0.5 text-sm font-bold text-ink shadow-sm backdrop-blur-md">
                        {product.price}
                      </span>
                      {product.category && (
                        <span className="absolute right-2.5 top-2.5 rounded-full border border-line bg-surface/90 px-2 py-0.5 text-[10px] font-semibold text-ink-soft backdrop-blur-md">
                          {product.category}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col gap-2 p-4">
                      <div>
                        <h3 className="font-display text-sm font-semibold leading-snug text-ink">{product.name}</h3>
                        {product.description && (
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-soft">{product.description}</p>
                        )}
                      </div>

                      <div className="rounded-xl border border-line/70 bg-bg/70 px-3 py-2 text-xs">
                        <p className="flex items-center gap-1.5 font-semibold text-ink">
                          <Store className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                          <span className="truncate">{product.businessName}</span>
                          {product.businessVerified && (
                            <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-label="Verified" />
                          )}
                        </p>
                        {product.businessLocation && (
                          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-faint">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="truncate">{product.businessLocation}</span>
                          </p>
                        )}
                      </div>

                      <div className="mt-auto flex items-center justify-between gap-2 pt-1 text-[11px]">
                        <span className="flex items-center gap-1.5 font-medium text-brand-700">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${product.businessIsOpen ? "bg-emerald-500" : "bg-ink-faint"}`}
                          />
                          {product.businessIsOpen ? "Open" : "Closed"}
                        </span>
                        <span className="text-ink-faint">
                          {product.stockQuantity > 0 ? `${product.stockQuantity} available` : "Made to order"}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleProductStoreOpen(product)}
                        className="min-h-10 w-full rounded-xl bg-brand-600 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-700"
                      >
                        Order from Store
                      </button>
                    </div>
                  </article>
                ))}

                {visibleProducts.length === 0 && (
                  <p className="col-span-full rounded-2xl border border-dashed border-line py-12 text-center text-sm text-ink-faint">
                    No products match {normalizedQuery ? `"${query}"` : category}.
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          <div role="tabpanel" aria-labelledby="tab-student" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-soft">
                {listings.length} item{listings.length === 1 ? "" : "s"} listed by students around campus
              </p>
              <button
                type="button"
                onClick={openPostDialog}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
              >
                <Plus className="h-4 w-4" /> Post Item
              </button>
            </div>

            {loading && listings.length === 0 ? (
              <p className="py-12 text-center text-sm text-ink-faint">Loading student listings…</p>
            ) : listings.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-line py-12 text-center text-sm text-ink-faint">
                No student listings yet. Be the first to post an item!
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:gap-5 xl:grid-cols-4">
                {listings.map((item, i) => {
                  const contactOpen = contactOpenId === item.id;
                  return (
                    <article key={item.id} className={`rise rise-${Math.min(i + 1, 4)} card card-lift group flex flex-col overflow-hidden`}>
                      <div className="relative">
                        <Photo
                          src={item.image}
                          alt={item.title}
                          icon={ShoppingBag}
                          tone={TONES[i % TONES.length]}
                          sizes="(min-width: 1024px) 25vw, 50vw"
                          className="h-36"
                          imgClassName="transition duration-500 motion-safe:group-hover:scale-105"
                          scrim="bg-gradient-to-t from-black/35 via-transparent to-transparent"
                        />
                        <span className="absolute bottom-3 left-3 rounded-full border border-line bg-surface/90 px-2.5 py-1 text-sm font-bold text-ink shadow-sm backdrop-blur-md">
                          {item.price}
                        </span>
                        {item.condition && (
                          <span className="absolute right-2.5 top-2.5 rounded-full bg-surface/95 px-2 py-0.5 text-[10px] font-semibold text-ink shadow-sm">
                            {item.condition}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col gap-2.5 p-4">
                        <h3 className="text-sm font-semibold leading-snug text-ink">{item.title}</h3>
                        <div className="flex items-center gap-2 text-xs text-ink-soft">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-100 text-[10px] font-bold text-brand-700">
                            {initials(item.seller)}
                          </span>
                          {item.seller}
                        </div>
                        <p className="flex items-center gap-1 text-xs text-ink-faint">
                          <Clock className="h-3.5 w-3.5" /> Listed {item.postedAgo}
                        </p>

                        {contactOpen && (
                          <div className="flex flex-col gap-1.5 rounded-xl border border-line bg-bg/80 p-3 text-xs text-ink-soft">
                            {item.location && (
                              <p className="flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                                {item.location}
                              </p>
                            )}
                            {item.phone ? (
                              <p className="flex items-center gap-1.5">
                                <Phone className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                                <a
                                  href={`tel:${item.phone.replace(/\s+/g, "")}`}
                                  className="font-semibold text-brand-700 hover:underline"
                                >
                                  {item.phone}
                                </a>
                              </p>
                            ) : (
                              <p className="text-ink-faint">No phone contact added for this listing.</p>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          aria-expanded={contactOpen}
                          onClick={() => setContactOpenId(contactOpen ? null : item.id)}
                          className="mt-auto min-h-10 w-full rounded-xl border border-brand-600 py-2.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
                        >
                          {contactOpen ? "Hide Contact" : "Message Seller"}
                        </button>
                        <ReportButton target={`Listing: ${item.title}`} className="self-end" />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive Storefront / Menu & Order Bag Modal Dialog */}
      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby="store-dialog-title"
        onClose={() => {
          setActiveBusiness(null);
          setStoreDetail(null);
          setStoreCategory("All");
          setHighlightedProductId(null);
          setOrderBag({});
          setCopiedOrder(false);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-3xl border border-line bg-surface p-0 text-ink shadow-[var(--shadow-lift)]"
      >
        {activeBusiness && (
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
                onClick={() => dialogRef.current?.close()}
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
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" /> {shownLocation}
                  </p>
                )}
                {shownHours && (
                  <p className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-brand-600" /> {shownHours}
                  </p>
                )}
                {shownPhone && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                    <a href={`tel:${shownPhone.replace(/\s+/g, "")}`} className="font-medium text-brand-700 hover:underline">
                      {shownPhone}
                    </a>
                  </p>
                )}
                {shownWebsite && /^https?:\/\//i.test(shownWebsite) && (
                  <p className="flex items-center gap-2">
                    <Globe className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                    <a href={shownWebsite} target="_blank" rel="noopener noreferrer" className="truncate font-medium text-brand-700 hover:underline">
                      {shownWebsite}
                    </a>
                  </p>
                )}
              </div>

              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold text-ink">
                  Products &amp; Menu ({shownProducts.length})
                </h2>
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
              ) : filteredModalProducts.length > 0 ? (
                <div className="flex flex-col divide-y divide-line rounded-2xl border border-line">
                  {filteredModalProducts.map((p) => {
                    const qty = orderBag[p.id] || 0;
                    const highlighted = String(highlightedProductId) === String(p.id);
                    return (
                      <div
                        key={p.id}
                        className={`flex flex-wrap items-center justify-between gap-3 p-3.5 sm:flex-nowrap ${
                          highlighted ? "bg-brand-50/70" : ""
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <Photo
                            src={p.image_url}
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
                          <span className="font-display text-sm font-semibold text-brand-700">
                            {formatNaira(p.price_kobo)}
                          </span>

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
                  <p className="font-display text-base font-bold text-brand-700">
                    Total {formatNaira(bagTotalKobo)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyOrder}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-brand-400"
                  >
                    {copiedOrder ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied order
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copy order list
                      </>
                    )}
                  </button>
                  {shownPhone && (
                    <a
                      href={`tel:${shownPhone.replace(/\s+/g, "")}`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
                    >
                      <Phone className="h-3.5 w-3.5" /> Call vendor
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </dialog>

      {/* Post Student Listing Modal Dialog */}
      <dialog
        ref={postDialogRef}
        closedby="any"
        aria-labelledby="post-listing-title"
        className="m-auto w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-3xl border border-line bg-surface p-0 text-ink shadow-[var(--shadow-lift)]"
      >
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h1 id="post-listing-title" className="font-display text-lg font-semibold text-ink">
              Post Student Item
            </h1>
            <button
              type="button"
              autoFocus={!session}
              aria-label="Close post listing dialog"
              onClick={() => postDialogRef.current?.close()}
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink-soft transition hover:bg-bg hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="overflow-y-auto p-5">
            {!session ? (
              <div className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-bg/70 p-4">
                <p className="text-sm text-ink-soft">
                  Sign in with your FUNAAB account to list items for fellow students on campus.
                </p>
                <Link
                  href="/login?next=%2Fmarketplace%3Ftab%3Dstudent"
                  className="inline-flex min-h-11 items-center rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
                >
                  Sign in to post
                </Link>
              </div>
            ) : (
              <PostStudentListingForm
                key={postDialogKey}
                idPrefix="modal-listing"
                autoFocusTitle
                onCancel={() => postDialogRef.current?.close()}
                onCreated={(created) => {
                  setListings((prev) => [created, ...prev]);
                  postDialogRef.current?.close();
                }}
              />
            )}
          </div>
        </div>
      </dialog>
    </AppShell>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense fallback={null}>
      <MarketplaceContent />
    </Suspense>
  );
}
