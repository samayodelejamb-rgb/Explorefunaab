import { formatNaira } from "@/lib/business-portal-context";

const PHOTOS = JSON.parse(process.env.NEXT_PUBLIC_PHOTOS || "{}");

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function normalizeImageCandidate(raw) {
  if (!raw || typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  const withSlash = trimmed.startsWith("/") ? trimmed : `/images/${trimmed}`;
  return withSlash.replace(/\.(jpe?g|png|webp|avif|svg)$/i, "");
}

function hasPhoto(candidate) {
  if (!candidate) return false;
  if (candidate.startsWith("http://") || candidate.startsWith("https://")) return true;
  if (Object.keys(PHOTOS).length === 0) return candidate.startsWith("/images/");
  return Boolean(PHOTOS[candidate]);
}

function firstExisting(...candidates) {
  for (const raw of candidates) {
    const candidate = normalizeImageCandidate(raw);
    if (hasPhoto(candidate)) return candidate;
  }
  return "";
}

function pickFirstValid(...candidates) {
  return firstExisting(...candidates) || "/images/categories/services";
}

function matchKeyword(text, rules) {
  const haystack = String(text || "");
  for (const [pattern, photo] of rules) {
    if (pattern.test(haystack) && hasPhoto(photo)) return photo;
  }
  return "";
}

// Seeded vendor/place keys whose bespoke shots were not yet added reuse the closest local photo.
const VENDOR_SLUG_FALLBACKS = {
  "/images/vendors/tudeetop-foods": "/images/vendors/delightsome-foodville",
  "/images/vendors/sans-buka": "/images/vendors/iya-waris-canteen",
  "/images/vendors/cakeville-patisserie": "/images/vendors/funaab-bakery-agro-mart",
  "/images/vendors/dalish-restaurant": "/images/vendors/g-place-lounge",
  "/images/vendors/spot5-grills": "/images/vendors/iya-kudi-suya-spot",
};

const PLACE_SLUG_FALLBACKS = {
  "/images/places/cents-complex": "/images/places/acad-building",
  "/images/places/colanim-auditorium": "/images/places/auditoriums-i-ii-iii",
  "/images/places/colbios-auditorium": "/images/places/colphys-lecture-complex",
  "/images/places/colends-auditorium": "/images/places/colamrud-lt-2",
  "/images/places/colerm-phase-2": "/images/places/chief-tony-anenih-lt",
  "/images/places/colplant-block": "/images/places/colamrud-lt-1",
  "/images/places/elias-bogoro-hall": "/images/places/new-lecture-theatre",
  "/images/places/mahmood-lecture-theatre": "/images/places/julius-okojie-auditorium",
  "/images/places/oba-lipede-multipurpose": "/images/places/auditoriums-i-ii-iii",
  "/images/places/pisad-auditorium": "/images/places/main-auditorium",
  "/images/places/prof-olusola-oyewole-lt": "/images/places/julius-okojie-auditorium",
  "/images/places/motion-ground": "/images/places/student-centre-lounge",
};

const BUSINESS_CATEGORY_FALLBACKS = {
  food: "/images/categories/food",
  fashion: "/images/vendors/beckies-place",
  tech: "/images/vendors/funaab-tech-hub",
  electronics: "/images/vendors/gadgetzone-abeokuta",
  printing: "/images/vendors/campusprint-hub",
  books: "/images/vendors/funaab-bookshop",
  pharmacy: "/images/vendors/honeyville-pharmacy",
  health: "/images/vendors/honeyville-pharmacy",
  groceries: "/images/vendors/thekaris-provisions",
  beauty: "/images/vendors/glow-and-style",
  services: "/images/categories/services",
};

const PLACE_CATEGORY_FALLBACKS = {
  "lecture halls": "/images/categories/lecture-halls",
  "cbt centres": "/images/categories/cbt-centres",
  food: "/images/categories/food",
  hangouts: "/images/categories/hangouts",
  sports: "/images/categories/sports",
  services: "/images/categories/services",
};

const EVENT_CATEGORY_FALLBACKS = {
  sports: "/images/events/inter-college-football",
  tech: "/images/events/techfest-2026",
  career: "/images/events/career-fair-2026",
  food: "/images/events/food-festival",
  social: "/images/events/hall-week-amosun-hall",
  academic: "/images/events/agric-economics-dept-dinner",
};

const PRODUCT_KEYWORD_RULES = [
  [/suya|gizzard|skewer|masa|grill/i, "/images/vendors/iya-kudi-suya-spot"],
  [/indomie|noodle/i, "/images/vendors/college-of-noodles"],
  [/pounded yam|egusi|amala|ewedu|semo|buka/i, "/images/vendors/iya-waris-canteen"],
  [/fried rice|chapman|zobo|turkey|lounge/i, "/images/vendors/g-place-lounge"],
  [/jollof|rice|chicken combo|food|meal/i, "/images/vendors/delightsome-foodville"],
  [/cake|bento|doughnut|pie|sausage roll|bread|pastr/i, "/images/vendors/funaab-bakery-agro-mart"],
  [/milk|cereal|golden morn|milo|bottle water|toiletries|provision|grocery/i, "/images/vendors/thekaris-provisions"],
  [/first-?aid|vitamin|antiseptic|sanitizer|wet wipes|pain relief|caplet|pharmacy/i, "/images/vendors/honeyville-pharmacy"],
  [/thesis|printing|past questions|passport|spiral|binding/i, "/images/vendors/campusprint-hub"],
  [/hoodie|polo|lab coat|notebook|drawing|tee-square|textbook/i, "/images/vendors/funaab-bookshop"],
  [/ankara|kaftan|senator|corporate shirt|hemming|alteration|tailor/i, "/images/vendors/beckies-place"],
  [/sneaker|low-top|socks|shoe/i, "/images/vendors/the-sneaker-plug"],
  [/tote bag|serum|body mist|lip gloss|beauty/i, "/images/vendors/glow-and-style"],
  [/power bank|charger|bluetooth|pods|earbud|flash drive|usb/i, "/images/vendors/gadgetzone-abeokuta"],
  [/laptop|elitebook|cooling pad|stand|repair/i, "/images/vendors/funaab-tech-hub"],
];

const LISTING_KEYWORD_RULES = [
  [/fridge/i, "/images/listings/mini-fridge-works-perfectly"],
  [/textbook|mth|book|past question|note/i, "/images/listings/mth-101-301-textbook-bundle"],
  [/laptop|hp|macbook|pc|phone|charger/i, "/images/listings/used-hp-elitebook-8gb-ram"],
  [/table|chair|desk|fan|bed/i, "/images/listings/reading-table-chair-barely-used"],
  [/bread|food|snack|cake/i, "/images/vendors/funaab-bakery-agro-mart"],
];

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

export function resolveMediaImage(imageUrl, imageKey, folder, title, category = "") {
  const directUrl = normalizeImageCandidate(imageUrl);
  if (hasPhoto(directUrl)) return directUrl;

  const directKey = normalizeImageCandidate(imageKey);
  if (hasPhoto(directKey)) return directKey;

  const titleKey = title ? `/images/${folder}/${slugify(title)}` : "";
  if (hasPhoto(titleKey)) return titleKey;

  if (folder === "vendors") {
    return pickFirstValid(
      VENDOR_SLUG_FALLBACKS[directKey],
      VENDOR_SLUG_FALLBACKS[titleKey],
      matchKeyword(`${title} ${category}`, PRODUCT_KEYWORD_RULES),
      BUSINESS_CATEGORY_FALLBACKS[String(category || "").toLowerCase()],
      "/images/categories/services"
    );
  }

  if (folder === "places") {
    return pickFirstValid(
      PLACE_SLUG_FALLBACKS[directKey],
      PLACE_SLUG_FALLBACKS[titleKey],
      PLACE_CATEGORY_FALLBACKS[String(category || "").toLowerCase()],
      "/images/categories/lecture-halls"
    );
  }

  if (folder === "events") {
    return pickFirstValid(
      EVENT_CATEGORY_FALLBACKS[String(category || "").toLowerCase()],
      "/images/events/techfest-2026"
    );
  }

  if (folder === "listings") {
    return pickFirstValid(
      matchKeyword(`${title} ${category}`, LISTING_KEYWORD_RULES),
      "/images/categories/services"
    );
  }

  return "/images/categories/services";
}

export function resolveBusinessImage(business) {
  if (!business) return "/images/categories/services";
  return resolveMediaImage(
    business.image_url ?? business.imageUrl,
    business.image_key ?? business.imageKey,
    "vendors",
    business.name ?? business.title,
    business.category
  );
}

export function resolveProductImage(product, businessImage = "", businessCategory = "") {
  if (!product) return pickFirstValid(businessImage, "/images/categories/services");
  const direct = firstExisting(product.image_url ?? product.imageUrl, product.image_key ?? product.imageKey);
  if (direct) return direct;

  const matched = matchKeyword(
    `${product.name || ""} ${product.category || ""} ${product.description || ""}`,
    PRODUCT_KEYWORD_RULES
  );
  if (matched) return matched;

  const catKey = String(product.category || businessCategory || "").toLowerCase();
  return pickFirstValid(businessImage, BUSINESS_CATEGORY_FALLBACKS[catKey], "/images/categories/services");
}

export function mapApiBusiness(b) {
  const businessImage = resolveBusinessImage(b);
  const previewProducts = Array.isArray(b.preview_products)
    ? b.preview_products.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category || "",
        description: p.description || "",
        priceKobo: p.price_kobo ?? 0,
        price: formatNaira(p.price_kobo ?? 0),
        stockQuantity: p.stock_quantity ?? 0,
        imageUrl: resolveProductImage(p, businessImage, b.category),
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
    image: businessImage,
  };
}

export function mapApiCatalogProduct(p) {
  const businessImage = resolveMediaImage(
    p.business_image_url,
    p.business_image_key,
    "vendors",
    p.business_name,
    p.business_category
  );

  return {
    id: p.id,
    name: p.name,
    category: p.category || p.business_category || "General",
    description: p.description || "",
    priceKobo: p.price_kobo ?? 0,
    price: formatNaira(p.price_kobo ?? 0),
    stockQuantity: p.stock_quantity ?? 0,
    isAvailable: p.is_available !== false,
    imageUrl: resolveProductImage(p, businessImage, p.business_category),
    businessId: p.business_id,
    businessName: p.business_name || "",
    businessCategory: p.business_category || "",
    businessLocation: p.business_location || "",
    businessPhone: p.business_phone || "",
    businessHours: p.business_hours || "",
    businessIsOpen: Boolean(p.business_is_open),
    businessVerified: Boolean(p.business_verified),
    businessImage,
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
    image: resolveMediaImage(l.image_url, l.image_key, "listings", l.title, l.category),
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
    image: resolveMediaImage(e.image_url, e.image_key, "events", e.title, e.category),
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
    image: resolveMediaImage(p.image_url, p.image_key, "places", p.id || p.name, p.category),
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
