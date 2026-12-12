"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Store, Users, X, Package, Plus, Search } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { FilterChip } from "@/components/filter-chip";
import { StatusBanner } from "@/components/status-banner";
import { CardSkeletonGrid } from "@/components/card-skeleton-grid";
import { BusinessCard, ProductCatalogCard, StudentListingCard } from "@/components/marketplace/marketplace-cards";

const StorefrontModalContent = dynamic(
  () => import("@/components/marketplace/storefront-dialog").then((mod) => mod.StorefrontModalContent),
  { ssr: false }
);
const PostStudentListingForm = dynamic(
  () => import("@/components/marketplace/post-student-listing-form").then((mod) => mod.PostStudentListingForm),
  { ssr: false }
);
import { marketplaceCategories } from "@/lib/mock-data";
import { apiRequest, fetchWithSWR, invalidateCachedApi, unwrapList } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatNaira } from "@/lib/business-portal-context";
import { attachLightDismiss } from "@/lib/dialog-utils";
import { mapApiBusiness, mapApiCatalogProduct, mapApiListing } from "@/lib/media-utils";

const BUSINESS_CATEGORIES = ["All", ...marketplaceCategories.filter((c) => c !== "Student to Student")];

// Fetch paginated product catalog (page 1 cached via SWR, remaining pages streamed quietly if needed).
async function fetchCatalogPages({ onFirstPage }) {
  const first = await fetchWithSWR("/marketplace/products/?page_size=100", {
    ttlMs: 180_000,
    onData: (data) => {
      onFirstPage?.(unwrapList(data).map(mapApiCatalogProduct));
    },
  });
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
  const [storeState, setStoreState] = useState({
    key: 0,
    business: null,
    detail: null,
    loading: false,
    focusProductId: null,
    seedBag: false,
  });

  const postDialogRef = useRef(null);
  const [postDialogKey, setPostDialogKey] = useState(0);

  async function openStoreDialog(item, focusProductId = null, seedBag = false) {
    setStoreState((prev) => ({
      key: prev.key + 1,
      business: item,
      detail: null,
      loading: true,
      focusProductId,
      seedBag,
    }));
    dialogRef.current?.showModal();

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(item.id));
    if (!isUuid) {
      setStoreState((prev) => ({ ...prev, loading: false }));
      return;
    }

    const res = await fetchWithSWR(`/marketplace/businesses/${item.id}/`, {
      ttlMs: 180_000,
      onData: (data) => {
        setStoreState((prev) => ({
          ...prev,
          detail: data,
          loading: false,
        }));
      },
    });
    if (!res.ok) {
      setStoreState((prev) => ({ ...prev, loading: false }));
    }
  }

  useEffect(() => {
    let active = true;
    let latestBusinesses = [];

    Promise.all([
      fetchWithSWR("/marketplace/businesses/?page_size=50", {
        ttlMs: 180_000,
        onData: (data) => {
          if (!active) return;
          latestBusinesses = unwrapList(data).map(mapApiBusiness);
          setBusinesses(latestBusinesses);
          setLoadError("");
          setLoading(false);
        },
      }),
      fetchCatalogPages({
        onFirstPage: (items) => {
          if (!active) return;
          setCatalogProducts(items);
          setLoading(false);
        },
      }),
      fetchWithSWR("/marketplace/listings/?page_size=50", {
        ttlMs: 120_000,
        onData: (data) => {
          if (!active) return;
          setListings(unwrapList(data).map(mapApiListing));
          setLoading(false);
        },
      }),
    ]).then(async ([bizRes, prodRes, listRes]) => {
      if (!active) return;

      if (prodRes.ok && prodRes.items.length > 0) {
        setCatalogProducts(prodRes.items);
      }
      if (!bizRes.ok && !prodRes.ok && !listRes.ok && latestBusinesses.length === 0) {
        setLoadError("Couldn't load the marketplace right now. Check your connection and try again.");
      }
      setLoading(false);

      if (initialStoreId && autoOpenedStoreRef.current !== initialStoreId) {
        autoOpenedStoreRef.current = initialStoreId;
        const match = latestBusinesses.find((b) => String(b.id) === String(initialStoreId));
        if (match) {
          await openStoreDialog(match);
        } else {
          const detailRes = await fetchWithSWR(`/marketplace/businesses/${initialStoreId}/`, {
            ttlMs: 180_000,
            onData: (detailData) => {
              if (!active) return;
              setStoreState((prev) => ({
                key: prev.key + 1,
                business: mapApiBusiness(detailData),
                detail: detailData,
                loading: false,
                focusProductId: null,
                seedBag: false,
              }));
              dialogRef.current?.showModal();
            },
          });
          if (active && detailRes.ok && detailRes.data) {
            setStoreState((prev) => ({
              key: prev.key + 1,
              business: mapApiBusiness(detailRes.data),
              detail: detailRes.data,
              loading: false,
              focusProductId: null,
              seedBag: false,
            }));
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
          biz.minPrice || (fromCatalog?.length ? formatNaira(Math.min(...fromCatalog.map((p) => p.priceKobo))) : "");
        return {
          ...biz,
          previewProducts: items,
          allCatalogProducts: fromCatalog ?? [],
          minPrice,
          productsCount: Math.max(biz.productsCount || 0, fromCatalog?.length || 0, items.length),
        };
      }),
    [businesses, productsByBusinessId]
  );

  const normalizedQuery = query.trim().toLowerCase();

  const visibleBusinesses = useMemo(
    () =>
      enrichedBusinesses.filter((item) => {
        if (category !== "All" && item.category !== category) return false;
        if (!normalizedQuery) return true;
        if ([item.title, item.category, item.location, item.description].some((f) => f && f.toLowerCase().includes(normalizedQuery))) {
          return true;
        }
        const pool = item.allCatalogProducts.length > 0 ? item.allCatalogProducts : item.previewProducts;
        return pool.some((p) => [p.name, p.category, p.description].some((f) => f && f.toLowerCase().includes(normalizedQuery)));
      }),
    [enrichedBusinesses, category, normalizedQuery]
  );

  const visibleProducts = useMemo(
    () =>
      catalogProducts.filter((p) => {
        if (category !== "All" && p.businessCategory !== category) return false;
        if (!normalizedQuery) return true;
        return [p.name, p.category, p.description, p.businessName, p.businessLocation, p.businessCategory].some(
          (f) => f && f.toLowerCase().includes(normalizedQuery)
        );
      }),
    [catalogProducts, category, normalizedQuery]
  );

  function handleProductStoreOpen(catalogProduct) {
    const existing = enrichedBusinesses.find((b) => String(b.id) === String(catalogProduct.businessId));
    const targetBiz = existing || {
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
    };
    openStoreDialog(targetBiz, catalogProduct.id, true);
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
                  active ? "border-brand-500 bg-brand-600 text-white shadow-sm" : "border-transparent text-ink-soft hover:text-ink"
                }`}
              >
                <m.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{m.label}</span>
                {m.count > 0 && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? "bg-white/20 text-white" : "bg-bg text-ink-faint"}`}>
                    {m.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </PageHeader>

      <div className="flex flex-col gap-6 p-4 lg:p-6">
        {loadError && <StatusBanner tone="error">{loadError}</StatusBanner>}

        {mode !== "student" ? (
          <div role="tabpanel" aria-labelledby={mode === "business" ? "tab-business" : "tab-products"} className="flex flex-col gap-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="scroll-row flex gap-2 overflow-x-auto pb-1">
                {BUSINESS_CATEGORIES.map((c) => (
                  <FilterChip key={c} active={category === c} onClick={() => setCategory(c)}>
                    {c}
                  </FilterChip>
                ))}
              </div>

              <div className="relative w-full lg:max-w-xs">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden="true" />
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
                  <button type="button" onClick={() => setMode("products")} className="font-semibold text-brand-700 hover:underline">
                    Browse all {catalogProducts.length} items directly →
                  </button>
                )}
              </div>
            )}

            {mode === "business" ? (
              loading && businesses.length === 0 ? (
                <CardSkeletonGrid count={6} columns="sm:grid-cols-2 xl:grid-cols-3" imageHeight="h-36" />
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5 xl:grid-cols-3">
                  {visibleBusinesses.map((item, i) => (
                    <BusinessCard key={item.id} item={item} index={i} onOpenStore={openStoreDialog} />
                  ))}
                  {visibleBusinesses.length === 0 && (
                    <p className="col-span-full rounded-2xl border border-dashed border-line py-12 text-center text-sm text-ink-faint">
                      No businesses match {normalizedQuery ? `"${query}"` : category}.
                    </p>
                  )}
                </div>
              )
            ) : loading && catalogProducts.length === 0 ? (
              <CardSkeletonGrid count={8} columns="sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" imageHeight="h-32" />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5 xl:grid-cols-4">
                {visibleProducts.map((product, i) => (
                  <ProductCatalogCard key={product.id} product={product} index={i} onOrderFromStore={handleProductStoreOpen} />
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
                onClick={() => {
                  setPostDialogKey((k) => k + 1);
                  postDialogRef.current?.showModal();
                }}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Post Item
              </button>
            </div>

            {loading && listings.length === 0 ? (
              <CardSkeletonGrid count={4} columns="grid-cols-2 sm:grid-cols-3 xl:grid-cols-4" imageHeight="h-36" />
            ) : listings.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-line py-12 text-center text-sm text-ink-faint">
                No student listings yet. Be the first to post an item!
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:gap-5 xl:grid-cols-4">
                {listings.map((item, i) => (
                  <StudentListingCard
                    key={item.id}
                    item={item}
                    index={i}
                    contactOpen={contactOpenId === item.id}
                    onToggleContact={() => setContactOpenId(contactOpenId === item.id ? null : item.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby="store-dialog-title"
        onClose={() =>
          setStoreState((prev) => ({
            ...prev,
            business: null,
            detail: null,
            loading: false,
            focusProductId: null,
            seedBag: false,
          }))
        }
        className="m-auto w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-3xl border border-line bg-surface p-0 text-ink shadow-[var(--shadow-lift)]"
      >
        {storeState.business && (
          <StorefrontModalContent
            key={storeState.key}
            business={storeState.business}
            storeDetail={storeState.detail}
            loadingStore={storeState.loading}
            initialFocusProductId={storeState.focusProductId}
            seedBagWithFocus={storeState.seedBag}
            onClose={() => dialogRef.current?.close()}
          />
        )}
      </dialog>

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
                <p className="text-sm text-ink-soft">Sign in with your FUNAAB account to list items for fellow students on campus.</p>
                <Link
                  href="/login?next=%2Fmarketplace%3Ftab%3Dstudent"
                  className="inline-flex min-h-11 items-center rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
                >
                  Sign in to post
                </Link>
              </div>
            ) : postDialogKey > 0 ? (
              <PostStudentListingForm
                key={postDialogKey}
                idPrefix="modal-listing"
                defaultPhone={session.phone || ""}
                autoFocusTitle
                onCancel={() => postDialogRef.current?.close()}
                onCreated={(created) => {
                  setListings((prev) => [created, ...prev]);
                  invalidateCachedApi("/marketplace/listings");
                  postDialogRef.current?.close();
                }}
              />
            ) : null}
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
