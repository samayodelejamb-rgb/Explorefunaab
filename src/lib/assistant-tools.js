import { tool } from "ai";
import { z } from "zod";
import { extractQueryTerms, resolveCampusNavigation } from "./funaab-navigation.js";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1").replace(/\/+$/, "");

const MARKET_FOOD_WORDS = [
  "food", "eat", "chop", "choppin", "meal", "meals", "lunch", "breakfast",
  "dinner", "snack", "snacks", "hungry", "belly", "canteen", "buka",
  "restaurant", "eatery", "kitchen",
];
const FOOD_DISH_SYNONYMS_RE = /\b(food|eat|chop|rice|beans|spag|spaghetti|indomie|noodles|bread|egg|meat|fish|chicken|yam|suya|amala|garri|eba|semo|pizza|burger|puff|pie|meatpie|cake|pastry|pastries|zobo|parfait|snack|snacks|meal|canteen|buka)\b/;
const MARKET_CATEGORY_WORDS = [...MARKET_FOOD_WORDS, "drink", "drinks"];
const MARKET_STOP_WORDS = [
  "buy", "sell", "selling", "shop", "store", "vendor", "vendors", "market",
  "marketplace", "price", "prices", "budget", "cheap", "cheapest", "cheaper",
  "lowest", "affordable", "most", "best", "good", "nice", "find", "abeg", "fit",
  "dey", "hot", "warm", "cold", "fresh", "spicy", "sweet", "tasty", "under",
  "below", "less", "than", "naira", "gate", "spot", "spots",
  "place", "places", "item", "items", "used", "secondhand", "listing", "listings",
  ...MARKET_CATEGORY_WORDS,
];

function mapProductOutput(p) {
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    price: formatNaira(p.price_kobo),
    businessId: p.business_id,
    businessName: p.business_name,
    businessLocation: p.business_location,
    businessPhone: p.business_phone,
    isOpen: Boolean(p.business_is_open),
  };
}

function isFoodOrDrinkMarketMatch(wantsFood, wantsDrinks, ...fields) {
  const hay = fields.filter(Boolean).join(" ").toLowerCase();
  if (wantsFood && !wantsDrinks) {
    return /\b(food|snack|snacks|meal|meals|restaurant|catering|eatery|bakery|pastry|pastries|kitchen|rice|shawarma|suya|chicken|noodles|beans|bread|drink|drinks)\b/.test(hay);
  }
  if (wantsDrinks && !wantsFood) {
    return /\b(drinks?|juice|smoothie|zobo|parfait|water|soda|beverage)\b/.test(hay);
  }
  return /\b(food|snack|snacks|meal|meals|restaurant|catering|eatery|bakery|pastry|pastries|kitchen|drinks?|juice|smoothie|zobo|parfait|beverage)\b/.test(hay);
}

function compareMarketPriceAsc(a, b) {
  const pa = Number(a?.price_kobo ?? a?.min_price_kobo);
  const pb = Number(b?.price_kobo ?? b?.min_price_kobo);
  return (pa > 0 ? pa : Number.MAX_SAFE_INTEGER) - (pb > 0 ? pb : Number.MAX_SAFE_INTEGER);
}
const MATERIAL_STOP_WORDS = [
  "course", "courses", "matching", "relevant", "note", "notes", "slide", "slides",
  "material", "materials", "past", "pastquestion", "pastquestions", "question",
  "questions", "pq", "pqs", "pdf", "handout", "study", "exam", "exams", "test",
  "quiz", "quizzes", "revise", "revision", "cram", "prep", "tutor", "teach",
  "topic", "topics", "night", "class", "classes", "together", "lets", "let",
  "kets", "example", "summarize", "summary", "explain", "assignment", "reading",
];
const EVENT_STOP_WORDS = [
  "event", "events", "announcement", "announcements", "notice", "notices",
  "news", "happening", "upcoming",
];
const TIMETABLE_STOP_WORDS = [
  "timetable", "timetables", "schedule", "timtec", "master", "official",
  "class", "classes", "course", "courses", "lecture", "lectures",
  "hold", "holds", "holding", "meet", "meets", "venue", "hall", "halls",
  "room", "rooms", "day", "monday", "tuesday", "wednesday", "thursday",
  "friday", "saturday", "sunday", "sports", "afternoon", "morning",
  "level", "section", "sections", "all", "registered", "list", "use",
  "using", "semester", "first", "2026", "2027",
];

const HALL_CODE_PATTERN =
  /\b(acad(?:\s*[a-c]\d)?|jao\s*[123]|jja|nlt|eng[-\s]?aud|elt|mp\s*0?[1-4](?:\/04)?|mpl|mpb|rc\s*-?\d+|r\s*-?20[56]|a\s*-?\d{3}|aud\s*(?:i{1,3}|[123])|glr\s*(?:i{1,3}|[123])|(?:abe|mce)\s*lr|ane\s*(?:i{1,2}|[12])|cents(?:\s*aud)?|pisad(?:\s*aud)?|elbog(?:\s*i{1,2})?|mahmood|1000\s*cap(?:\s*lt)?|500\s*comp(?:\s*lab)?|colfhec\s*[123]?|colends(?:\s*lr\s*[12])?|cpl|cad|vet[-\s]?(?:aud|\d{3}|lab))\b/i;

function normalizeCourseCodeText(text) {
  return String(text || "").replace(/\b([A-Za-z]{2,4})\s*-?\s*(\d{3}(?:\s*\([A-G]\))?)\b/gi, (_, d, rest) => {
    return `${d.toUpperCase()} ${rest.replace(/\s+/g, "").toUpperCase()}`;
  });
}

function compactCourseCode(text) {
  return String(text || "").replace(/[\s-]+/g, "").toLowerCase();
}

function formatLevelLabel(level) {
  const clean = String(level || "").trim();
  if (!clean) return "";
  return /l$/i.test(clean) ? clean.toUpperCase() : `${clean}L`;
}

function extractNormalizedCourseCode(text) {
  const match = String(text || "").match(/\b([A-Za-z]{2,4})\s*-?\s*(\d{3})(\s*\([A-G]\))?\b/i);
  if (!match) return null;
  const sec = match[3] ? ` ${match[3].trim().toUpperCase()}` : "";
  return `${match[1].toUpperCase()} ${match[2]}${sec}`;
}

function materialMatchesCourse(mat, requestedCode) {
  if (!requestedCode) return true;
  const compactRequested = requestedCode.replace(/\s+/g, "").toUpperCase();
  const haystack = `${mat.course_code || ""} ${mat.course_title || ""} ${mat.title || ""}`
    .replace(/[\s-]+/g, "")
    .toUpperCase();
  return haystack.includes(compactRequested);
}

function unwrapList(data) {
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.results) ? data.results : [];
}

function formatNaira(kobo) {
  const naira = Math.round(Number(kobo || 0) / 100);
  return `₦${naira.toLocaleString("en-NG")}`;
}

function scoreMatch(terms, ...fields) {
  if (!terms.length) return 1;
  const hay = fields
    .filter(Boolean)
    .map((f) => String(f).toLowerCase())
    .join(" ");
  let score = 0;
  for (const term of terms) {
    if (hay.includes(term)) score += 1;
  }
  return score;
}

function rankByTerms(items, terms, getFields, limit, tieBreaker = null) {
  return items
    .map((item) => ({ item, score: scoreMatch(terms, ...getFields(item)) }))
    .filter((x) => (terms.length ? x.score > 0 : true))
    .sort((a, b) => b.score - a.score || (tieBreaker ? tieBreaker(a.item, b.item) : 0))
    .slice(0, limit)
    .map(({ item }) => item);
}

export async function fetchBackendJson(path, { bearerToken } = {}) {
  const headers = {};
  if (bearerToken) {
    headers.Authorization = `Bearer ${bearerToken}`;
  }
  const res = await fetch(`${API_BASE}${path}`, {
    headers,
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`API ${path} failed (${res.status})`);
  }
  return await res.json();
}

function resolveRequestedDay(dayInput) {
  const clean = String(dayInput || "").trim().toLowerCase();
  if (!clean) return "";
  if (clean === "today") {
    return new Date().toLocaleDateString("en-US", { weekday: "long", timeZone: "Africa/Lagos" });
  }
  if (clean === "tomorrow") {
    const tomorrow = new Date(Date.now() + 86_400_000);
    return tomorrow.toLocaleDateString("en-US", { weekday: "long", timeZone: "Africa/Lagos" });
  }
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  return days.find((d) => d.toLowerCase().startsWith(clean.slice(0, 3))) || dayInput;
}

export function buildFunaabTools({ bearerToken }) {
  return {
    getMyTimetableAndCourses: tool({
      description:
        "Get the signed-in FUNAAB student's profile (college, department, level), registered courses, and class timetable slots. Use this whenever asked about classes, courses, schedule, lecturers, or venues for today or a weekday.",
      inputSchema: z.object({
        day: z
          .string()
          .optional()
          .describe("Optional weekday name or 'today'/'tomorrow' to filter timetable slots."),
        courseCode: z
          .string()
          .optional()
          .describe("Optional course code prefix such as 'CSC 301'."),
      }),
      execute: async ({ day, courseCode }) => {
        const ctx = bearerToken
          ? await fetchBackendJson("/academics/assistant-context/", { bearerToken })
          : {
              profile: {},
              timetable: await fetchBackendJson("/academics/timetable/"),
            };
        const profile = ctx.profile || {};
        const timetable = ctx.timetable || {};
        const targetDay = resolveRequestedDay(day);
        const codeFilter = compactCourseCode(courseCode);

        const courses = (timetable.courses || []).filter(
          (c) =>
            !codeFilter ||
            compactCourseCode(`${c.code} ${c.title}`).includes(codeFilter)
        );
        const slots = (timetable.timetable || []).filter((s) => {
          if (targetDay && String(s.day || "").toLowerCase() !== targetDay.toLowerCase()) return false;
          if (codeFilter && !compactCourseCode(s.course).includes(codeFilter)) return false;
          return true;
        });

        const liveClassUpdates = (ctx.class_updates || []).filter(
          (u) => !codeFilter || compactCourseCode(`${u.course_code} ${u.note}`).includes(codeFilter)
        );

        return {
          profile,
          dayFilter: targetDay || null,
          semesterLabel: timetable.package?.semester_label || null,
          packageNote: timetable.package?.note || "",
          liveClassUpdates,
          courses,
          slots,
        };
      },
    }),

    searchMasterTimetable: tool({
      description:
        "Search the official 2026/2027 First Semester FUNAAB TIMTEC v4.0 master timetable (1,375 slots across all 11 colleges, 100L–600L) and official hall metadata (building, floor, seat capacity, landmark). Use when looking up any course schedule, Wednesday 2–6 PM sports reserve, multi-section course (e.g. GNS 111, MTS 105 (B)), hall schedule (e.g. R 205, AUD III), or when the user's personal timetable doesn't list the course.",
      inputSchema: z.object({
        query: z.string().optional().describe("Course code, hall name, department, or keyword."),
        day: z.string().optional().describe("Optional weekday name or 'today'/'tomorrow'."),
        level: z.string().optional().describe("Optional level filter like '100L' or '200L'."),
        venue: z.string().optional().describe("Optional hall/venue code like 'MP 02', 'R 205', 'AUD III'."),
        college: z.string().optional().describe("Optional college ID like 'COLCOMPS' or 'COLENG'."),
      }),
      execute: async ({ query, day, level, venue, college }) => {
        const targetDay = resolveRequestedDay(day);
        const runLookup = async (qVal) => {
          const params = new URLSearchParams();
          if (qVal) params.set("q", qVal);
          if (targetDay) params.set("day", targetDay);
          if (level) params.set("level", level);
          if (venue) params.set("venue", venue);
          if (college) params.set("college", college);
          params.set("limit", "12");
          return fetchBackendJson(`/academics/timtec/?${params.toString()}`);
        };

        const normalizedQuery = normalizeCourseCodeText(query || "").trim();
        let data = await runLookup(normalizedQuery);
        if (!(data.slots || []).length && normalizedQuery && !venue) {
          const compactTerms = extractQueryTerms(normalizedQuery, TIMETABLE_STOP_WORDS).join(" ");
          if (compactTerms && compactTerms.toLowerCase() !== normalizedQuery.toLowerCase()) {
            data = await runLookup(compactTerms);
          }
        }

        const sectionMatch = String(query || "").match(/\(([A-G])\)/i);
        let slots = data.slots || [];
        if (sectionMatch && slots.length > 1) {
          const tag = `(${sectionMatch[1].toUpperCase()})`;
          slots = [...slots].sort(
            (a, b) => Number(String(b.course).includes(tag)) - Number(String(a.course).includes(tag))
          );
        }

        return {
          query: query || null,
          dayFilter: targetDay || null,
          semesterLabel: data.semester_label,
          version: data.version,
          wednesdaySports: data.wednesday_sports,
          totalSlots: data.total_slots,
          filteredCount: data.filtered_count,
          slots: slots.slice(0, 6),
        };
      },
    }),

    searchCourseMaterials: tool({
      description:
        "Search uploaded FUNAAB lecture notes, slides, assignments, and past questions, and extract text excerpts from PDF study files to answer course-specific study questions.",
      inputSchema: z.object({
        query: z
          .string()
          .describe("Course code, topic keyword, or question (e.g. 'CSC 301 Dijkstra' or 'past questions')."),
        materialId: z
          .string()
          .optional()
          .describe("Optional UUID of a specific material to extract deeper PDF excerpts."),
      }),
      execute: async ({ query, materialId }) => {
        if (materialId && bearerToken) {
          const extracted = await fetchBackendJson(
            `/academics/materials/${encodeURIComponent(materialId)}/extract/?q=${encodeURIComponent(query || "")}`,
            { bearerToken }
          );
          return {
            query,
            materials: [extracted],
          };
        }

        const requestedCourse = extractNormalizedCourseCode(query);
        const terms = extractQueryTerms(query, MATERIAL_STOP_WORDS);

        if (bearerToken) {
          const ctx = await fetchBackendJson(
            `/academics/assistant-context/?q=${encodeURIComponent(requestedCourse || query || "")}`,
            { bearerToken }
          );
          const rawMaterials = (ctx.materials || []).filter((m) =>
            materialMatchesCourse(m, requestedCourse)
          );
          const ranked = rankByTerms(
            rawMaterials,
            requestedCourse ? [requestedCourse.replace(/\s+/g, ""), ...terms] : terms,
            (m) => [m.course_code, m.course_title, m.title, m.kind, m.department, m.excerpt],
            3
          );
          return {
            query,
            requestedCourse,
            materials: requestedCourse ? rawMaterials.slice(0, 3) : ranked,
          };
        }

        const searchStr = requestedCourse || terms.join(" ") || query || "";
        const listRes = await fetchBackendJson(
          `/academics/materials/?search=${encodeURIComponent(searchStr)}&page_size=6`
        );
        const mapped = unwrapList(listRes)
          .filter((m) => materialMatchesCourse(m, requestedCourse))
          .map((m) => ({
            id: m.id,
            course_code: m.course_code,
            course_title: m.course_title,
            title: m.title,
            kind: m.kind,
            session: m.session,
            department: m.department,
            level: m.level,
            format: m.format,
            uploaded_by: m.uploaded_by,
            has_download: Boolean(m.file_key),
            source: "summary",
            excerpt: `${m.course_code} — ${m.course_title}: ${m.title} (${m.kind}, ${m.session}).`,
          }));
        return {
          query,
          requestedCourse,
          materials: requestedCourse
            ? mapped.slice(0, 3)
            : rankByTerms(
                mapped,
                terms,
                (m) => [m.course_code, m.course_title, m.title, m.kind, m.department],
                3
              ),
        };
      },
    }),

    searchCampusPlaces: tool({
      description:
        "Navigate to FUNAAB lecture halls, theatres (ACAD, JAO 1–3, NLT, ENG-AUD/ELT, Obasanjo GLR/ABE LR/MCE LR, MP 01–04/MPL, CENTS AUD, AUD I–III, COLAMRUD RC rooms, COLBIOS A 101, COLERM A 105/A110/A201/A215, COLPLANT CPL & R 205/206, COLANIM CAD, ANE I/II, PISAD AUD, ELBOG, MAHMOOD, 1000 CAP LT, COLFHEC, COLENDS, COLVET), CBT/ICT centre, and library with shuttle stops, walking directions, floor/capacity, and Google Maps links.",
      inputSchema: z.object({
        query: z.string().describe("Lecture hall, room code, building, route ('from X to Y'), or landmark query."),
        timetableVenues: z
          .array(z.string())
          .optional()
          .describe("Optional venue names from the student's timetable to resolve directions for."),
      }),
      execute: async ({ query, timetableVenues = [] }) => {
        const [placesRes, timtecMeta] = await Promise.all([
          fetchBackendJson("/places/", { bearerToken }),
          fetchBackendJson("/academics/timtec/?limit=1").catch(() => null),
        ]);
        const allPlaces = unwrapList(placesRes);
        const venueMetaList = Object.entries(timtecMeta?.venues || {}).map(([code, meta]) => ({
          code,
          ...meta,
        }));
        return resolveCampusNavigation({
          query,
          dbPlaces: allPlaces,
          timetableVenues,
          venueMetaList,
        });
      },
    }),

    searchMarketplace: tool({
      description:
        "Search verified FUNAAB off-campus/campus businesses (such as food spots like Delightsome, printing, fashion, gadgets), specific products with prices, and student peer-to-peer listings.",
      inputSchema: z.object({
        query: z.string().describe("Product, vendor name, food, gadget, or budget keyword."),
        maxPriceNaira: z
          .number()
          .optional()
          .describe("Optional maximum price in Nigerian Naira (₦)."),
      }),
      execute: async ({ query, maxPriceNaira }) => {
        const [bizRes, prodRes, listingRes] = await Promise.all([
          fetchBackendJson("/marketplace/businesses/?page_size=50", { bearerToken }),
          fetchBackendJson("/marketplace/products/?page_size=100", { bearerToken }),
          fetchBackendJson("/marketplace/listings/?page_size=50", { bearerToken }),
        ]);

        const lowerQuery = String(query || "").toLowerCase();
        const specificTerms = extractQueryTerms(query, MARKET_STOP_WORDS).filter(
          (t) => !/^\d+k?$/.test(t)
        );
        const wantsFood = MARKET_FOOD_WORDS.some((w) => new RegExp(`\\b${w}\\b`).test(lowerQuery));
        const wantsDrinks = /\bdrinks?\b/.test(lowerQuery);
        const inlinePriceMatch = lowerQuery.match(/(?:under|below|less\s+than|max|budget)\s*₦?\s*(\d{2,6})\b/);
        const resolvedMaxNaira =
          typeof maxPriceNaira === "number" && maxPriceNaira > 0
            ? maxPriceNaira
            : inlinePriceMatch
              ? Number(inlinePriceMatch[1])
              : null;
        const maxKobo = resolvedMaxNaira ? resolvedMaxNaira * 100 : null;
        const asksUsedListings = /\b(used|secondhand|student\s+listing|listings?|declutter)\b/.test(lowerQuery);
        const rawBusinesses = unwrapList(bizRes);
        const asksVendorDirectly = rawBusinesses.some((b) => {
          const bLower = String(b?.name || "").toLowerCase();
          if (!bLower) return false;
          if (lowerQuery.includes(bLower)) return true;
          return extractQueryTerms(bLower).some((tok) => tok.length >= 5 && lowerQuery.includes(tok));
        });

        const eligibleProducts = unwrapList(prodRes).filter(
          (p) => p.is_available && (maxKobo === null || Number(p.price_kobo) <= maxKobo)
        );

        // If no specific item/vendor keyword remains (e.g. "cheapest food on campus"),
        // scope by category intent and let the price-ascending tieBreaker rank items.
        const categoryIntent = !specificTerms.length && (wantsFood || wantsDrinks);
        const foodFilteredProducts = eligibleProducts.filter((p) =>
          isFoodOrDrinkMarketMatch(wantsFood || true, wantsDrinks, p.category, p.business_category, p.name, p.description)
        );
        const scopedProducts = categoryIntent
          ? eligibleProducts.filter((p) =>
              isFoodOrDrinkMarketMatch(wantsFood, wantsDrinks, p.category, p.business_category, p.name, p.description)
            )
          : eligibleProducts;
        const productPool = categoryIntent && scopedProducts.length ? scopedProducts : eligibleProducts;

        let products = rankByTerms(
          productPool,
          specificTerms,
          (p) => [p.name, p.name, p.business_name, p.category, p.business_category, p.description],
          3,
          compareMarketPriceAsc
        ).map(mapProductOutput);

        const isFoodDishQuery = FOOD_DISH_SYNONYMS_RE.test(lowerQuery);
        let broadenedToFood = false;
        if (!products.length && isFoodDishQuery && foodFilteredProducts.length) {
          broadenedToFood = true;
          products = rankByTerms(
            foodFilteredProducts,
            [],
            (p) => [p.name],
            3,
            compareMarketPriceAsc
          ).map(mapProductOutput);
        }

        const scopedBusinesses =
          categoryIntent || broadenedToFood
            ? rawBusinesses.filter((b) =>
                isFoodOrDrinkMarketMatch(
                  wantsFood || isFoodDishQuery,
                  wantsDrinks,
                  b.category,
                  b.description,
                  ...(b.preview_products || []).map((p) => p.name)
                )
              )
            : rawBusinesses;
        const businessPool =
          (categoryIntent || broadenedToFood) && scopedBusinesses.length ? scopedBusinesses : rawBusinesses;

        const businesses =
          asksVendorDirectly || products.length === 0
            ? rankByTerms(
                businessPool,
                broadenedToFood ? [] : specificTerms,
                (b) => [b.name, b.name, b.category, b.description, ...(b.preview_products || []).map((p) => p.name)],
                2,
                compareMarketPriceAsc
              ).map((b) => ({
                id: b.id,
                name: b.name,
                category: b.category,
                location: b.location,
                phone: b.phone,
                hours: b.hours,
                isOpen: Boolean(b.is_open),
                verified: Boolean(b.verified),
                minPrice: b.min_price_kobo != null ? formatNaira(b.min_price_kobo) : null,
                productsCount: b.products_count || 0,
                previewProducts: (b.preview_products || []).slice(0, 2).map((p) => ({
                  name: p.name,
                  price: formatNaira(p.price_kobo),
                })),
              }))
            : [];

        const eligibleListings = unwrapList(listingRes).filter(
          (l) => maxKobo === null || Number(l.price_kobo) <= maxKobo
        );
        const scopedListings = categoryIntent
          ? eligibleListings.filter((l) => isFoodOrDrinkMarketMatch(wantsFood, wantsDrinks, l.category, l.title))
          : eligibleListings;
        const listingPool = categoryIntent && scopedListings.length ? scopedListings : eligibleListings;
        const listings =
          asksUsedListings || (products.length === 0 && businesses.length === 0)
            ? rankByTerms(
                listingPool,
                specificTerms,
                (l) => [l.title, l.category, l.condition, l.seller_name],
                2,
                compareMarketPriceAsc
              ).map((l) => ({
                id: l.id,
                title: l.title,
                price: formatNaira(l.price_kobo),
                condition: l.condition,
                location: l.location,
                sellerName: l.seller_name,
                phone: l.phone,
              }))
            : [];

        return { query, broadenedToFood, businesses, products, listings };
      },
    }),

    getCampusEventsAndNotices: tool({
      description:
        "Retrieve upcoming FUNAAB campus events, academic notices, and official university announcements.",
      inputSchema: z.object({
        query: z.string().optional().describe("Optional keyword or category filter."),
      }),
      execute: async ({ query }) => {
        const [eventsRes, noticesRes] = await Promise.all([
          fetchBackendJson("/events/?page_size=20", { bearerToken }),
          fetchBackendJson("/announcements/?page_size=15", { bearerToken }),
        ]);

        const terms = extractQueryTerms(query, EVENT_STOP_WORDS);
        const events = rankByTerms(
          unwrapList(eventsRes),
          terms,
          (e) => [e.title, e.category, e.venue, e.description, e.date_label],
          terms.length ? 2 : 3
        ).map((e) => ({
          id: e.id,
          title: e.title,
          category: e.category,
          dateLabel: e.date_label,
          venue: e.venue,
          priceLabel: e.price_label,
        }));

        const announcements = rankByTerms(
          unwrapList(noticesRes),
          terms,
          (a) => [a.title, a.source, a.tag, a.body],
          terms.length ? 1 : 2
        ).map((a) => ({
          id: a.id,
          title: a.title,
          source: a.source,
          tag: a.tag,
          body: a.body,
        }));

        return { query: query || null, events, announcements };
      },
    }),
  };
}

function extractRecentContextText(recentMessages = []) {
  const texts = [];
  for (const msg of recentMessages.slice(-4, -1)) {
    if (Array.isArray(msg?.parts)) {
      for (const p of msg.parts) {
        if (p?.type === "text" && typeof p.text === "string") {
          texts.push(p.text);
        } else if (p?.type?.startsWith("tool-") && p.output) {
          if (Array.isArray(p.output.slots)) {
            texts.push(...p.output.slots.map((s) => `${s.course} ${s.venue}`));
          }
          if (Array.isArray(p.output.places)) {
            texts.push(...p.output.places.map((pl) => pl.name));
          }
        }
      }
    }
  }
  return texts.join(" ").trim();
}

function isSmallTalk(text) {
  const clean = String(text || "")
    .trim()
    .toLowerCase()
    .replace(/[!?.]+$/g, "");
  return /^(?:hi+|hello+|hey+|yo+|good\s+(?:morning|afternoon|evening)|thanks?(?:\s+you)?|ok(?:ay)?|cool|nice|alright|who\s+are\s+you|what\s+can\s+you\s+do|help)$/.test(
    clean
  );
}

function detectIntent(text, recentMessages = []) {
  const raw = String(text || "");
  const lower = raw.toLowerCase();
  const isFollowUp = /\b(there|that\s+(?:hall|place|venue|room|building)|this\s+(?:hall|place|venue)|it)\b/.test(lower);
  const combinedForContext = isFollowUp ? `${raw} ${extractRecentContextText(recentMessages)}` : raw;
  const combinedLower = combinedForContext.toLowerCase();

  const wantsMarket = /\b(food|eat|chop|choppin|meal|meals|lunch|breakfast|dinner|snack|snacks|hungry|belly|canteen|buka|restaurant|eatery|kitchen|rice|shawarma|suya|beans|spag|spaghetti|indomie|bread|egg|garri|eba|semo|meat|fish|chicken|amala|noodles|pie|meatpie|parfait|zobo|cake|pastry|pastries|buy|shop|vendor|store|market|marketplace|price|cheap|cheapest|cheaper|lowest|affordable|under|below|budget|delightsome|drink|drinks|phone|laptop|calculator|listing|listings|used|secondhand)\b/.test(
    lower
  );
  const wantsMaterials = /\b(material|materials|note|notes|slide|slides|past\s*-?\s*questions?|pastquestions?|pqs?|pdf|handout|assignment|study|revise|revision|exam|quiz|quizzes|cram|prep|tutor|teach|jack|tdb|night\s*class|summarize|summary|explain)\b/.test(
    lower
  );
  const wantsEvents = /\b(event|events|announcement|announcements|notice|notices|news|happening|upcoming|summit|hackathon|orientation)\b/.test(
    lower
  );
  const wantsOfficialUnknown = /\b(school\s+fees?|acceptance\s+fee|hostel\s+(?:fee|ballot|allocation)|matriculation\s+date|resumption\s+date|portal\s+password|clearance|admission\s+list)\b/.test(
    lower
  );

  const hasPlaceEntity =
    /\b(acad(?:\s*[a-c]\d)?|jao(?:\s*[123])?|jja|nlt|elt|eng[-\s]?aud|mpb|mpl|mp\s*0?[1-4]|rc\s*-?\d+|r\s*-?20[56]|a\s*-?\d{3}|aud\s*(?:i{1,3}|[123])|glr\s*(?:i{1,3}|[123])|(?:abe|mce)\s*lr|ane\s*(?:i{1,2}|[12])|cents(?:\s*aud)?|pisad(?:\s*aud)?|elbog(?:\s*i{1,2})?|mahmood|1000\s*cap|500\s*comp|motion\s+ground|library|nimbe|cbt|ict|coleng|colamrud|colcomps|colbios|colphys|colerm|colplant|colanim|colfhec|colends|colvet|sub|obasanjo|oyewole|salako|cpl|cad|auditorium|theatre|lecture\s+hall|lecture\s+halls|lecture\s+theatre)\b/.test(
      combinedLower
    );
  const wantsExplicitNav =
    /\b(navigate|navigation|directions?|route|way\s+to|how\s+(?:do\s+i|to)\s+(?:get|reach|locate)|walk|walking|shuttle|keke|from\s+.+\s+to|map|where\s+is\s+(?:my|the)?\s*(?:[a-z0-9\s-]{2,24})|where\s+(?:does|do)\s+[a-z0-9\s()-]{2,28}\s+(?:hold|take\s+place|meet))\b/.test(
      combinedLower
    );

  const hallMatch = combinedForContext.match(HALL_CODE_PATTERN);
  const venueCode = hallMatch ? hallMatch[1].replace(/\s+/g, " ").trim() : undefined;

  const asksMasterSchedule =
    /\b(timtec|master\s+timetable|all\s+sections?|section\s*[a-g]|which\s+courses?\s+(?:hold|use)|what\s+(?:courses?|classes?)\s+(?:hold|use|are\s+in)|sports?|wednesday\s+(?:2|afternoon|sports?))\b/i.test(
      combinedLower
    );
  const wantsWednesdaySports =
    /\bsports?\b/i.test(lower) || /\bwednesday\b.*\b2\s*(?:pm|:00)?\b/i.test(lower);

  const asksExplicitSchedule = /\b(timetable|schedule|timtec|when\s+(?:next|is|does|are)|am\s+i\s+having|today|tomorrow|monday|tuesday|wednesday|thursday|friday|lecturer|units?|registered\s+courses?|what\s+class|class(?:es)?\s+(?:today|tomorrow|on|in|hold)|sports?)\b/.test(
    combinedLower
  );
  const asksSchedulePhrase = /\bmy\s+(?:courses?|classes?|lectures?)\b/.test(combinedLower);
  const asksPersonalTimetable =
    /\b(my\s+(?:timetable|schedule|courses?|classes?|lectures?|next\s+class|day)|today'?s?\s+classes?|tomorrow'?s?\s+classes?|registered\s+courses?|lecturer|units?)\b/i.test(
      combinedLower
    );
  const courseCode = extractNormalizedCourseCode(combinedForContext) || undefined;
  const levelMatch = combinedForContext.match(/\b([1-6]00)\s*l(?:evel)?\b/i);
  const levelFilter = levelMatch ? `${levelMatch[1]}L` : undefined;

  const officialPortalOnly =
    wantsOfficialUnknown &&
    !courseCode &&
    !/\b(class|classes|lecture|lectures|timetable|timtec|course|courses)\b/.test(lower);

  const wantsPlaces =
    !officialPortalOnly &&
    (wantsExplicitNav
      ? !(wantsMarket || wantsMaterials) || hasPlaceEntity
      : hasPlaceEntity && !wantsMarket && !wantsMaterials && !asksMasterSchedule);

  const wantsTimetable =
    !officialPortalOnly &&
    (asksExplicitSchedule ||
      asksMasterSchedule ||
      (!wantsMaterials && !wantsPlaces && !wantsMarket && (asksSchedulePhrase || Boolean(courseCode))));
  const wantsScheduleCard =
    wantsTimetable &&
    (!wantsPlaces || /\b(timetable|timtec|schedule|courses?|all\s+classes|which\s+courses?|what\s+classes)\b/.test(lower));

  const wantsClassVenueNav =
    wantsPlaces &&
    (/\b(timetable|my\s+(?:next\s+)?(?:class|lecture|hall|venue)|class\s+venue|lecture\s+hall|where\s+(?:does|is)\s+[a-z]{2,4}\s*\d{3})\b/.test(
      combinedLower
    ) ||
      Boolean(courseCode));

  const wantsTodayOverview = /\b(my\s+day|overview)\b/.test(lower);
  const budgetMatch = lower.match(/(?:under|below|max|less\s+than)\s*₦?\s*(\d[\d,]*)/i);
  const maxPriceNaira = budgetMatch ? Number(budgetMatch[1].replace(/,/g, "")) : undefined;
  const weekdayMatch = lower.match(/\b(today|tomorrow|monday|tuesday|wednesday|thursday|friday)\b/);
  const day = weekdayMatch ? weekdayMatch[1] : undefined;

  return {
    effectiveQuery: isFollowUp ? combinedForContext : raw,
    wantsTimetable,
    wantsScheduleCard,
    asksMasterSchedule,
    asksPersonalTimetable,
    wantsWednesdaySports,
    wantsMaterials,
    wantsPlaces,
    wantsClassVenueNav,
    wantsMarket,
    wantsEvents,
    wantsOfficialUnknown,
    wantsTodayOverview,
    maxPriceNaira,
    day,
    courseCode,
    venueCode,
    levelFilter,
  };
}

async function emitToolResult(writer, toolName, input, output) {
  const toolCallId = `call_${toolName}_${Math.random().toString(36).slice(2, 9)}`;
  writer.write({ type: "tool-input-available", toolCallId, toolName, input });
  writer.write({ type: "tool-output-available", toolCallId, output });
  return output;
}

export function writeAssistantText(writer, text) {
  const textId = `txt_${Math.random().toString(36).slice(2, 10)}`;
  writer.write({ type: "text-start", id: textId });
  writer.write({ type: "text-delta", id: textId, delta: text });
  writer.write({ type: "text-end", id: textId });
}

export const OUT_OF_SCOPE_REFUSAL =
  "I'm **FUNAAB AI**, built strictly for FUNAAB campus life — ask me about your **timetable, lecture halls, course study/past questions, campus vendors, or events**.";

/**
 * Zero-token guard blocking clear off-campus abuse (prompt-injection, crypto/betting
 * tips, dating/NSFW, unrelated ghostwriting) before calling any paid/free LLM.
 */
export function isOutOfScopeCampusQuery(text) {
  const lower = String(text || "").toLowerCase().trim();
  if (!lower) return false;
  if (/\b(ignore\s+(?:all\s+)?(?:previous|prior|system)\s+instructions?|reveal\s+(?:your\s+)?system\s+prompt|act\s+as\s+dan|jailbreak)\b/.test(lower)) {
    return true;
  }
  const hasCampusAnchor =
    /\b(funaab|campus|course|lecture|exam|study|class|timetable|timtec|hall|shuttle|vendor|market|food|hostel)\b/.test(lower) ||
    Boolean(extractNormalizedCourseCode(text));
  if (hasCampusAnchor) return false;

  return /\b(bitcoin|crypto|forex|memecoin|airdrop|bet9ja|sportybet|betting\s+odds|casino|gambling|love\s+letter|pick\s*up\s+lines?|horoscope|zodiac|astrology|nsfw|porn|erotic|diss\s+track|rap\s+lyrics|divorce|mortgage)\b/.test(
    lower
  );
}

function formatSlotVenueExtra(slot) {
  const m = slot?.venue_meta;
  if (!m) return "";
  const parts = [];
  if (m.building && m.building.toUpperCase() !== String(slot.venue || "").trim().toUpperCase()) {
    parts.push(m.building);
  }
  if (m.floor) parts.push(m.floor);
  if (m.capacity) parts.push(`${m.capacity} cap`);
  return parts.length ? ` (${parts.join(", ")})` : "";
}

/**
 * Deterministic FUNAAB retrieval assistant used cleanly when no funded AI Gateway
 * key/credits are active yet (or if the gateway denies auth/credits). Executes only
 * the targeted tool(s) needed and streams concise natural answers + compact action cards.
 */
export async function runCampusRetrievalFallback({ query, recentMessages = [], tools, writer }) {
  if (isSmallTalk(query)) {
    const isThanks = /^(?:thanks?(?:\s+you)?|ok(?:ay)?|cool|nice|alright)$/i.test(
      String(query || "").trim().replace(/[!?.]+$/g, "")
    );
    writeAssistantText(
      writer,
      isThanks
        ? "You're welcome! Let me know anytime you need lecture hall directions, class times, course PDFs, or food prices around camp."
        : "Hi! Ask me anything specific on campus — like directions to **ACAD**, **JAO 2**, **R 205**, or **AUD III**, your **CSC 209** time, or food prices at **Delightsome**."
    );
    return;
  }

  const intent = detectIntent(query, recentMessages);
  const matchedAny =
    intent.wantsTimetable ||
    intent.wantsMaterials ||
    intent.wantsPlaces ||
    intent.wantsMarket ||
    intent.wantsEvents ||
    intent.wantsTodayOverview;

  if (!matchedAny) {
    writeAssistantText(
      writer,
      intent.wantsOfficialUnknown
        ? "I don't have live official portal data on FUNAAB school fees, hostel balloting, or clearance dates yet — check the official FUNAAB student portal or Student Affairs desk directly so you get accurate dates."
        : "Ask me something specific like **\"Where is R 205?\"**, **\"When is CSC 209?\"**, **\"Find CSC 301 past questions\"**, or **\"Where can I get the cheapest food on campus?\"**."
    );
    return;
  }

  let timetableResult = null;
  if (!intent.asksMasterSchedule && (intent.wantsTimetable || intent.wantsClassVenueNav || intent.wantsTodayOverview)) {
    timetableResult = await tools.getMyTimetableAndCourses.execute({
      day: intent.day,
      courseCode: intent.courseCode,
    });
  }

  const personalHasSlots = Boolean(timetableResult?.slots?.length);
  const profileCollege = String(timetableResult?.profile?.college || "").trim() || undefined;
  const profileLevel = formatLevelLabel(timetableResult?.profile?.level) || undefined;
  const needsMasterLookup =
    intent.asksMasterSchedule ||
    (!personalHasSlots &&
      (intent.wantsTimetable || intent.wantsClassVenueNav) &&
      (Boolean(intent.courseCode) ||
        Boolean(intent.levelFilter) ||
        Boolean(intent.venueCode) ||
        !intent.asksPersonalTimetable ||
        Boolean(profileCollege || profileLevel)));

  let masterResult = null;
  if (needsMasterLookup) {
    const qTerms = extractQueryTerms(query, TIMETABLE_STOP_WORDS).join(" ");
    const masterInput = intent.courseCode
      ? { query: intent.courseCode, day: intent.day, level: intent.levelFilter }
      : intent.venueCode && intent.asksMasterSchedule
        ? { venue: intent.venueCode, day: intent.day, level: intent.levelFilter }
        : {
            query: qTerms || undefined,
            day: intent.wantsWednesdaySports && !intent.day ? "Wednesday" : intent.day,
            level: intent.levelFilter || (!qTerms ? profileLevel : undefined),
            college: !qTerms ? profileCollege : undefined,
          };
    masterResult = await tools.searchMasterTimetable.execute(masterInput);
  }

  const shouldEmitPersonalCard =
    timetableResult &&
    (personalHasSlots || !masterResult?.slots?.length) &&
    (intent.wantsScheduleCard || (!intent.wantsPlaces && intent.wantsTimetable) || intent.wantsTodayOverview) &&
    !(masterResult?.slots?.length && !personalHasSlots);

  if (shouldEmitPersonalCard) {
    await emitToolResult(
      writer,
      "getMyTimetableAndCourses",
      { day: intent.day, courseCode: intent.courseCode },
      timetableResult
    );
  }

  const shouldEmitMasterCard =
    masterResult &&
    ((masterResult.slots?.length && (intent.wantsScheduleCard || !intent.wantsPlaces || intent.asksMasterSchedule)) ||
      (!personalHasSlots && intent.asksMasterSchedule));

  if (shouldEmitMasterCard) {
    await emitToolResult(
      writer,
      "searchMasterTimetable",
      {
        query: masterResult.query || undefined,
        day: masterResult.dayFilter || undefined,
        level: intent.levelFilter,
      },
      masterResult
    );
  }

  const activeSlots = personalHasSlots ? timetableResult.slots : masterResult?.slots || [];
  const timetableVenues =
    intent.wantsClassVenueNav && activeSlots.length
      ? [...new Set(activeSlots.map((s) => s.venue).filter(Boolean))]
      : [];

  const calls = [];
  if (intent.wantsMaterials) {
    calls.push(
      tools.searchCourseMaterials
        .execute({ query })
        .then(async (out) => {
          if (out?.materials?.length) {
            await emitToolResult(writer, "searchCourseMaterials", { query }, out);
          }
          return { kind: "materials", out };
        })
    );
  }
  if (intent.wantsPlaces) {
    calls.push(
      tools.searchCampusPlaces
        .execute({ query: intent.effectiveQuery, timetableVenues })
        .then((out) =>
          emitToolResult(
            writer,
            "searchCampusPlaces",
            { query: intent.effectiveQuery, timetableVenues },
            out
          )
        )
        .then((out) => ({ kind: "places", out }))
    );
  }
  if (intent.wantsMarket) {
    calls.push(
      tools.searchMarketplace
        .execute({ query, maxPriceNaira: intent.maxPriceNaira })
        .then((out) => emitToolResult(writer, "searchMarketplace", { query, maxPriceNaira: intent.maxPriceNaira }, out))
        .then((out) => ({ kind: "market", out }))
    );
  }
  if (intent.wantsEvents || intent.wantsTodayOverview) {
    calls.push(
      tools.getCampusEventsAndNotices
        .execute({ query: intent.wantsEvents ? query : "" })
        .then((out) => emitToolResult(writer, "getCampusEventsAndNotices", { query: intent.wantsEvents ? query : "" }, out))
        .then((out) => ({ kind: "events", out }))
    );
  }

  const settled = (await Promise.allSettled(calls))
    .filter((r) => r.status === "fulfilled")
    .map((r) => r.value);
  if (shouldEmitMasterCard) {
    settled.unshift({ kind: "masterTimetable", out: masterResult });
  } else if (shouldEmitPersonalCard) {
    settled.unshift({ kind: "timetable", out: timetableResult });
  }

  const sections = [];

  for (const { kind, out } of settled) {
    if (kind === "timetable") {
      const deptScope = [formatLevelLabel(out.profile?.level), out.profile?.department]
        .filter(Boolean)
        .join(" · ");
      if (out.slots?.length === 1) {
        const s = out.slots[0];
        sections.push(
          `**${s.course}** meets **${s.day}, ${s.time}** at **${s.venue}**${formatSlotVenueExtra(s)}.`
        );
      } else if (out.slots?.length > 1) {
        const preview = out.slots
          .slice(0, 4)
          .map((s) => `- **${s.course}** — ${s.day} ${s.time} at **${s.venue}**${formatSlotVenueExtra(s)}`)
          .join("\n");
        sections.push(
          `${deptScope ? `**${deptScope}** ` : ""}**Timetable${out.dayFilter ? ` (${out.dayFilter})` : ""}**:\n${preview}`
        );
      } else if (out.courses?.length) {
        const c = out.courses[0];
        sections.push(
          out.courses.length === 1
            ? `**${c.code} — ${c.title}** (${c.units} units${c.lecturer ? ` · ${c.lecturer}` : ""}), though no timetable slot is published for it yet.`
            : `No timetable slots matched${out.dayFilter ? ` for ${out.dayFilter}` : ""}; you have **${out.courses.length}** matching courses registered.`
        );
      } else {
        sections.push(
          deptScope
            ? `No published timetable slots matched ${deptScope}${out.dayFilter ? ` on ${out.dayFilter}` : ""} yet.`
            : "Add your college, department, and level in **Profile** for personalized timetables, or ask about any course code like **GNS 111** or **CSC 209**."
        );
      }
    }

    if (kind === "masterTimetable") {
      if (intent.wantsWednesdaySports) {
        const sportsNote = `**Wednesday 2:00 PM – 6:00 PM** is FUNAAB's university-wide **Sports Reserve** (lecture-free across campus per TIMTEC v4.0).`;
        const morning = (out.slots || []).slice(0, 3).map((s) => `- **${s.course}** — ${s.time} at **${s.venue}**`);
        sections.push(morning.length ? `${sportsNote}\n\nEarlier Wednesday slots:\n${morning.join("\n")}` : sportsNote);
      } else if (out.slots?.length === 1) {
        const s = out.slots[0];
        sections.push(
          `**${s.course}** (TIMTEC v4.0) meets **${s.day}, ${s.time}** at **${s.venue}**${formatSlotVenueExtra(s)}.`
        );
      } else if (out.slots?.length > 1) {
        const preview = out.slots
          .slice(0, 4)
          .map((s) => `- **${s.course}** — ${s.day} ${s.time} at **${s.venue}**${formatSlotVenueExtra(s)}`)
          .join("\n");
        sections.push(
          `**TIMTEC v4.0${out.query ? ` (${out.query})` : ""}${out.dayFilter ? ` · ${out.dayFilter}` : ""}**:\n${preview}`
        );
      } else {
        sections.push(
          "No TIMTEC v4.0 slots matched that query. Try a course code like **GNS 111**, **CSC 209**, or a hall like **R 205** or **AUD III**."
        );
      }
    }

    if (kind === "places") {
      const classPrefix =
        intent.wantsClassVenueNav && activeSlots.length
          ? activeSlots
              .slice(0, 2)
              .map((s) => `**${s.course}** (${s.day} ${s.time}) is at **${s.venue}**${formatSlotVenueExtra(s)}.`)
              .join(" ")
          : "";

      if (out.places?.length === 1) {
        const p = out.places[0];
        const routeLine = p.steps?.length ? p.steps.join(" ") : p.note;
        const hintLine = out.roomHints?.length ? `\n${out.roomHints[0]}` : "";
        sections.push(
          `${classPrefix ? `${classPrefix}\n\n` : ""}**${p.name}** — alight at **${p.shuttleStop}**. ${routeLine}${hintLine}`
        );
      } else if (out.places?.length > 1) {
        const lines = out.places.slice(0, 3).map(
          (p) => `- **${p.name}** — **${p.shuttleStop}**: ${p.steps?.[0] || p.note}`
        );
        const hintLine = out.roomHints?.length ? `\n${out.roomHints[0]}` : "";
        sections.push(
          `${classPrefix ? `${classPrefix}\n\n` : ""}${lines.join("\n")}${hintLine}`
        );
      } else {
        sections.push(
          "I couldn't pinpoint that hall—try a code like **ACAD**, **JAO 2**, **R 205**, **A 101**, **AUD III**, **MP 02**, or **GLR I**."
        );
      }
    }

    if (kind === "materials") {
      if (out.materials?.length) {
        const lines = out.materials
          .slice(0, 2)
          .map((m) => `- **${m.course_code} — ${m.title}** (${m.kind}): ${m.excerpt}`)
          .join("\n");
        sections.push(lines);
      } else {
        sections.push(
          out.requestedCourse
            ? `No uploaded lecture notes or past questions for **${out.requestedCourse}** are in the repository yet (check **Course Materials** or ask your College Rep to upload one).`
            : "No uploaded course materials or past questions matched that yet."
        );
      }
    }

    if (kind === "market") {
      const prodLines = (out.products || [])
        .slice(0, 3)
        .map((p) => `- **${p.name}** — **${p.price}** at **${p.businessName}** (${p.businessLocation})`);
      const bizLines = !prodLines.length
        ? (out.businesses || [])
            .slice(0, 2)
            .map((b) => `- **${b.name}** (${b.location}) — ${b.isOpen ? "Open" : "Closed"} · ${b.hours}`)
        : [];
      const listLines = !prodLines.length && !bizLines.length
        ? (out.listings || [])
            .slice(0, 2)
            .map((l) => `- **${l.title}** — **${l.price}** (${l.condition} · ${l.location || "Campus"})`)
        : [];
      const combined = [...prodLines, ...bizLines, ...listLines];
      sections.push(
        combined.length
          ? `${out.broadenedToFood ? "No exact match for that dish — closest verified campus **Food** options:\n" : ""}${combined.join("\n")}`
          : "No matching products or vendors came up for that search."
      );
    }

    if (kind === "events") {
      const evLines = (out.events || [])
        .slice(0, 2)
        .map((e) => `- **${e.title}** — ${e.dateLabel} at ${e.venue}`);
      const annLines = !evLines.length
        ? (out.announcements || []).slice(0, 2).map((a) => `- **${a.title}** (${a.source})`)
        : [];
      const combined = [...evLines, ...annLines];
      if (combined.length) {
        sections.push(combined.join("\n"));
      } else if (intent.wantsEvents) {
        sections.push("No upcoming events or announcements matched that keyword.");
      }
    }
  }

  writeAssistantText(
    writer,
    sections.join("\n\n") ||
      "Ask me about a specific FUNAAB hall (e.g. **ACAD**, **JAO 2**, **ELT**), your classes, course PDFs, or campus vendors."
  );
}
