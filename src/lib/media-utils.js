import { formatNaira } from "@/lib/business-portal-context";

export function buildWhatsAppUrl(phone, message = "") {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  const normalized =
    digits.startsWith("0") && digits.length === 11
      ? `234${digits.slice(1)}`
      : digits.startsWith("234")
        ? digits
        : digits.length === 10
          ? `234${digits}`
          : digits;
  const textParam = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${normalized}${textParam}`;
}

export function resolveMediaImage(imageUrl, imageKey, folder, title) {
  if (imageUrl) return imageUrl;
  if (imageKey) {
    if (imageKey.startsWith("http") || imageKey.startsWith("/")) return imageKey;
    return `/images/${imageKey.replace(/\.[^.]+$/, "")}`;
  }
  const slug = String(title || "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return `/images/${folder}/${slug}`;
}

export function mapApiBusiness(b) {
  const previewProducts = Array.isArray(b.preview_products)
    ? b.preview_products.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category || "",
        description: p.description || "",
        priceKobo: p.price_kobo ?? 0,
        price: formatNaira(p.price_kobo ?? 0),
        stockQuantity: p.stock_quantity ?? 0,
        imageUrl: p.image_url || "",
      }))
    : [];

  return {
    id: b.id,
    title: b.name,
    category: b.category,
    description: b.description || "",
    location: b.location || "",
    phone: b.phone || "",
    website: b.website || "",
    status: b.is_open ? "Open" : "Closed",
    hours: b.hours || "Opens 8:00 AM",
    cta: b.category === "Food" ? "View Menu" : "View Products",
    verified: b.verified,
    productsCount: b.products_count ?? previewProducts.length,
    minPriceKobo: b.min_price_kobo ?? null,
    minPrice: b.min_price_kobo != null ? formatNaira(b.min_price_kobo) : "",
    previewProducts,
    image: resolveMediaImage(b.image_url, b.image_key, "vendors", b.name),
  };
}

export function mapApiCatalogProduct(p) {
  return {
    id: p.id,
    name: p.name,
    category: p.category || p.business_category || "General",
    description: p.description || "",
    priceKobo: p.price_kobo ?? 0,
    price: formatNaira(p.price_kobo ?? 0),
    stockQuantity: p.stock_quantity ?? 0,
    isAvailable: p.is_available !== false,
    imageUrl: p.image_url || "",
    businessId: p.business_id,
    businessName: p.business_name || "",
    businessCategory: p.business_category || "",
    businessLocation: p.business_location || "",
    businessPhone: p.business_phone || "",
    businessHours: p.business_hours || "",
    businessIsOpen: Boolean(p.business_is_open),
    businessVerified: Boolean(p.business_verified),
    businessImage: resolveMediaImage(p.business_image_url, p.business_image_key, "vendors", p.business_name),
  };
}

export function mapApiListing(l) {
  return {
    id: l.id,
    title: l.title,
    category: l.category,
    price: formatNaira(l.price_kobo),
    seller: l.seller_name,
    phone: l.phone || "",
    location: l.location || "",
    condition: l.condition || "Used",
    postedAgo: l.created_at
      ? new Date(l.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
      : "Recently",
    image: resolveMediaImage(l.image_url, l.image_key, "listings", l.title),
  };
}

export function mapApiEvent(e) {
  const dateLabel = e.date_label || "";
  let dayMatch = dateLabel.match(/\b(\d{1,2})\b/);
  let monthMatch = dateLabel.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/i);
  if ((!dayMatch || !monthMatch) && e.event_date) {
    const parsed = new Date(`${e.event_date}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime())) {
      dayMatch = dayMatch || [null, String(parsed.getUTCDate())];
      monthMatch = monthMatch || [
        null,
        parsed.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
      ];
    }
  }
  const count = Number(e.interested_count || 0);
  const interested =
    count >= 1000 ? `${(count / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(count);

  return {
    id: e.id,
    title: e.title,
    category: e.category,
    day: dayMatch ? dayMatch[1].padStart(2, "0") : "--",
    month: monthMatch ? monthMatch[1].toUpperCase() : "SOON",
    date: dateLabel || e.event_date || "TBA",
    venue: e.venue,
    contactPhone: e.contact_phone || "",
    interested,
    price: String(e.price_label || "Free").replace(/^NGN\s+/i, "₦"),
    description: e.description || "",
    image: resolveMediaImage(e.image_url, e.image_key, "events", e.title),
  };
}

export function buildEventTicketWhatsAppUrl(event) {
  if (!event?.contactPhone) return "";
  const isFree = String(event.price || "").trim().toLowerCase() === "free";
  const msg = isFree
    ? `Hello, I'd like to RSVP for "${event.title}" (${event.date} at ${event.venue}) via Explore FUNAAB.`
    : `Hello, I'd like to get a ticket for "${event.title}" (${event.date} at ${event.venue}, ${event.price}) via Explore FUNAAB.`;
  return buildWhatsAppUrl(event.contactPhone, msg);
}

export function mapApiPlace(p) {
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    note: p.note || "",
    lat: p.latitude ? Number(p.latitude) : null,
    lng: p.longitude ? Number(p.longitude) : null,
    image: resolveMediaImage(null, p.image_key, "places", p.id || p.name),
  };
}

export function mapApiAnnouncement(a) {
  return {
    id: a.id,
    title: a.title,
    source: a.source,
    tag: a.tag,
    body: a.body || "",
    verified: Boolean(a.verified),
    postedAt: a.created_at
      ? new Date(a.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
      : "Recently",
  };
}
