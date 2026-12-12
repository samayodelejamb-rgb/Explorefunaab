"use client";

import { ShoppingBag, Star, Clock, BadgeCheck, Store, MapPin, MessageCircle } from "lucide-react";
import { Photo } from "@/components/photo";
import { ReportButton } from "@/components/report-button";
import { FEATURES } from "@/lib/features";
import { getInitials } from "@/lib/format";
import { buildWhatsAppUrl } from "@/lib/media-utils";

const TONES = ["brand", "amber", "violet", "rose"];

export function BusinessCard({ item, index, onOpenStore }) {
  const remainingCount = Math.max(
    0,
    (item.productsCount || 0) - Math.min(item.previewProducts.length, 3)
  );

  return (
    <article className={`rise rise-${Math.min(index + 1, 4)} card card-lift group flex flex-col overflow-hidden ${index >= 6 ? "cv-card" : ""}`}>
      <div className="relative">
        <Photo
          src={item.image}
          alt={item.title}
          icon={ShoppingBag}
          tone={TONES[index % TONES.length]}
          priority={index < 3}
          sizes="(min-width: 1280px) 320px, (min-width: 640px) 300px, 340px"
          className="h-36"
          imgClassName="transition duration-500 motion-safe:group-hover:scale-105"
          scrim="bg-gradient-to-t from-black/45 via-black/10 to-transparent"
        />
        {item.verified && (
          <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-full border border-line bg-surface/90 px-2.5 py-1 text-[10px] font-bold text-brand-700 shadow-sm backdrop-blur-md">
            <BadgeCheck className="h-3 w-3" aria-hidden="true" /> Verified
          </span>
        )}
        <span
          className={`absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-sm backdrop-blur-md ${
            item.status === "Open" ? "bg-emerald-950/85 text-emerald-200" : "bg-surface/90 text-ink"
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
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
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
            <Star className="h-3.5 w-3.5 fill-accent-500 text-accent-500" aria-hidden="true" />
            {item.rating} ({item.ratingCount})
          </p>
        )}

        {item.previewProducts.length > 0 ? (
          <div className="rounded-xl border border-line/80 bg-bg/70 p-2.5">
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-faint">
              {item.category === "Food" ? "Featured Menu" : "Popular Products"}
            </p>
            <ul className="flex flex-col divide-y divide-line/60">
              {item.previewProducts.slice(0, 3).map((prod) => (
                <li key={prod.id} className="flex items-center justify-between gap-2 py-1.5 text-xs first:pt-0 last:pb-0">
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
            onClick={() => onOpenStore(item)}
            className="min-h-10 flex-1 rounded-xl bg-brand-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-700"
          >
            {item.productsCount > 0 ? `${item.cta} (${item.productsCount})` : item.cta}
          </button>
          <ReportButton target={`Business: ${item.title}`} />
        </div>
      </div>
    </article>
  );
}

export function ProductCatalogCard({ product, index, onOrderFromStore }) {
  return (
    <article className={`rise rise-${Math.min(index + 1, 4)} card card-lift group flex flex-col overflow-hidden ${index >= 6 ? "cv-card" : ""}`}>
      <div className="relative">
        <Photo
          src={product.imageUrl || product.businessImage}
          alt={product.name}
          icon={ShoppingBag}
          tone={TONES[index % TONES.length]}
          priority={index < 4}
          sizes="(min-width: 1280px) 280px, (min-width: 640px) 300px, 340px"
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
            <Store className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
            <span className="truncate">{product.businessName}</span>
            {product.businessVerified && (
              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-label="Verified" />
            )}
          </p>
          {product.businessLocation && (
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-faint">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{product.businessLocation}</span>
            </p>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-1 text-[11px]">
          <span className="flex items-center gap-1.5 font-medium text-brand-700">
            <span
              className={`h-1.5 w-1.5 rounded-full ${product.businessIsOpen ? "bg-emerald-500" : "bg-ink-faint"}`}
              aria-hidden="true"
            />
            {product.businessIsOpen ? "Open" : "Closed"}
          </span>
          <span className="text-ink-faint">
            {product.stockQuantity > 0 ? `${product.stockQuantity} available` : "Made to order"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOrderFromStore(product)}
          className="min-h-10 w-full rounded-xl bg-brand-600 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-700"
        >
          Order from Store
        </button>
      </div>
    </article>
  );
}

export function StudentListingCard({ item, index, contactOpen, onToggleContact }) {
  return (
    <article className={`rise rise-${Math.min(index + 1, 4)} card card-lift group flex flex-col overflow-hidden ${index >= 6 ? "cv-card" : ""}`}>
      <div className="relative">
        <Photo
          src={item.image}
          alt={item.title}
          icon={ShoppingBag}
          tone={TONES[index % TONES.length]}
          priority={index < 4}
          sizes="(min-width: 1280px) 260px, (min-width: 640px) 220px, 180px"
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
            {getInitials(item.seller, "ST")}
          </span>
          {item.seller}
        </div>
        <p className="flex items-center gap-1 text-xs text-ink-faint">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Listed {item.postedAgo}
        </p>

        {contactOpen && (
          <div className="flex flex-col gap-1.5 rounded-xl border border-line bg-bg/80 p-3 text-xs text-ink-soft">
            {item.location && (
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
                {item.location}
              </p>
            )}
            {item.phone ? (
              <p className="flex items-center gap-1.5">
                <MessageCircle className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
                <a
                  href={buildWhatsAppUrl(
                    item.phone,
                    `Hello ${item.seller || "there"}, I'm interested in "${item.title}" on Explore FUNAAB.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-brand-700 hover:underline"
                >
                  WhatsApp · {item.phone}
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
          onClick={onToggleContact}
          className="mt-auto min-h-10 w-full rounded-xl border border-brand-600 py-2.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
        >
          {contactOpen ? "Hide Contact" : "Message Seller"}
        </button>
        <ReportButton target={`Listing: ${item.title}`} className="self-end" />
      </div>
    </article>
  );
}
