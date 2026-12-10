import { tool } from "ai";
import { z } from "zod";
import { extractQueryTerms, resolveCampusNavigation } from "./funaab-navigation.js";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1").replace(/\/+$/, "");

const MARKET_CATEGORY_WORDS = ["food", "eat", "drink", "drinks"];
const MARKET_STOP_WORDS = [
  "buy", "sell", "selling", "shop", "store", "vendor", "vendors", "market",
  "marketplace", "price", "prices", "budget", "cheap", "affordable", "under",
  "below", "less", "than", "naira", "gate", "spot", "spots", "place", "places",
  "item", "items", "used", "secondhand", "listing", "listings",
  ...MARKET_CATEGORY_WORDS,
];
const MATERIAL_STOP_WORDS = [
  "course", "courses", "matching", "relevant", "note", "notes", "slide", "slides",
  "material", "materials", "past", "question", "questions", "pq", "pdf", "handout",
  "study", "exam", "summarize", "summary", "explain", "assignment",
];
const EVENT_STOP_WORDS = [
  "event", "events", "announcement", "announcements", "notice", "notices",
  "news", "happening", "upcoming",
];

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
        const codeFilter = String(courseCode || "").trim().toLowerCase();

        const courses = (timetable.courses || []).filter(
          (c) => !codeFilter || `${c.code} ${c.title}`.toLowerCase().includes(codeFilter)
        );
        const slots = (timetable.timetable || []).filter((s) => {
          if (targetDay && String(s.day || "").toLowerCase() !== targetDay.toLowerCase()) return false;
          if (codeFilter && !String(s.course || "").toLowerCase().includes(codeFilter)) return false;
          return true;
        });

        return {
          profile,
          dayFilter: targetDay || null,
          semesterLabel: timetable.package?.semester_label || null,
          packageNote: timetable.package?.note || "",
          courses,
          slots,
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

        const terms = extractQueryTerms(query, MATERIAL_STOP_WORDS);

        if (bearerToken) {
          const ctx = await fetchBackendJson(
            `/academics/assistant-context/?q=${encodeURIComponent(query || "")}`,
            { bearerToken }
          );
          const rawMaterials = ctx.materials || [];
          const ranked = rankByTerms(
            rawMaterials,
            terms,
            (m) => [m.course_code, m.course_title, m.title, m.kind, m.department, m.excerpt],
            2
          );
          return {
            query,
            materials: ranked.length ? ranked : rawMaterials.slice(0, 2),
          };
        }

        const listRes = await fetchBackendJson(
          `/academics/materials/?search=${encodeURIComponent(terms.join(" ") || query || "")}&page_size=6`
        );
        const mapped = unwrapList(listRes).map((m) => ({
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
          materials: rankByTerms(
            mapped,
            terms,
            (m) => [m.course_code, m.course_title, m.title, m.kind, m.department],
            2
          ),
        };
      },
    }),

    searchCampusPlaces: tool({
      description:
        "Navigate to FUNAAB lecture halls, theatres (ACAD, JAO/JJA, NLT, ELT/ENG-AUD, MPB/MP 01-03, CENTS, COLENG, COLAMRUD, COLCOMPS, COLBIOS, COLPHYS, COLERM, COLPLANT, COLANIM, COLFHEC, COLENDS, COLVET), CBT/ICT centre, library, and campus hangouts with shuttle stops, step-by-step walking directions, room-code decoding (RC/A101/A201), and Google Maps links.",
      inputSchema: z.object({
        query: z.string().describe("Lecture hall, room code, building, route ('from X to Y'), or landmark query."),
        timetableVenues: z
          .array(z.string())
          .optional()
          .describe("Optional venue names from the student's timetable to resolve directions for."),
      }),
      execute: async ({ query, timetableVenues = [] }) => {
        const allPlaces = unwrapList(await fetchBackendJson("/places/", { bearerToken }));
        return resolveCampusNavigation({
          query,
          dbPlaces: allPlaces,
          timetableVenues,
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

        const specificTerms = extractQueryTerms(query, MARKET_STOP_WORDS);
        const categoryStop = MARKET_STOP_WORDS.filter((w) => !MARKET_CATEGORY_WORDS.includes(w));
        const terms = specificTerms.length ? specificTerms : extractQueryTerms(query, categoryStop);
        const maxKobo = typeof maxPriceNaira === "number" && maxPriceNaira > 0 ? maxPriceNaira * 100 : null;
        const lowerQuery = String(query || "").toLowerCase();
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
        const products = rankByTerms(
          eligibleProducts,
          terms,
          (p) => [p.name, p.name, p.business_name, p.category, p.business_category, p.description],
          3,
          (a, b) => Number(a.price_kobo) - Number(b.price_kobo)
        ).map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          price: formatNaira(p.price_kobo),
          businessId: p.business_id,
          businessName: p.business_name,
          businessLocation: p.business_location,
          businessPhone: p.business_phone,
          isOpen: Boolean(p.business_is_open),
        }));

        const businesses =
          asksVendorDirectly || products.length === 0
            ? rankByTerms(
                rawBusinesses,
                terms,
                (b) => [b.name, b.name, b.category, b.description, ...(b.preview_products || []).map((p) => p.name)],
                2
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
        const listings =
          asksUsedListings || (products.length === 0 && businesses.length === 0)
            ? rankByTerms(
                eligibleListings,
                terms,
                (l) => [l.title, l.category, l.condition, l.seller_name],
                2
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

        return { query, businesses, products, listings };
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

  const wantsMarket = /\b(food|eat|rice|shawarma|suya|beans|bread|amala|noodles|buy|shop|vendor|store|market|marketplace|price|cheap|affordable|under|below|budget|delightsome|drink|drinks|phone|laptop|calculator|listing|listings|used|secondhand)\b/.test(
    lower
  );
  const wantsMaterials = /\b(material|materials|note|notes|slide|slides|past\s+question|past\s+questions|pq|pdf|handout|assignment|study|exam|summarize|summary|explain)\b/.test(
    lower
  );
  const wantsEvents = /\b(event|events|announcement|announcements|notice|notices|news|happening|upcoming|summit|hackathon|orientation)\b/.test(
    lower
  );

  const hasPlaceEntity =
    /\b(acad|jao|jja|nlt|elt|eng[-\s]?aud|mpb|mpl|mp\s*0?[1-3]|rc\s*-?\d+|a\s*\d{3}|cents|motion\s+ground|library|nimbe|cbt|ict|coleng|colamrud|colcomps|colbios|colphys|colerm|colplant|colanim|colfhec|colends|colvet|sub|obasanjo|oyewole|salako|auditorium|theatre|lecture\s+hall|lecture\s+halls|lecture\s+theatre)\b/.test(
      combinedLower
    );
  const wantsExplicitNav =
    /\b(navigate|navigation|directions?|route|way\s+to|how\s+(?:do\s+i|to)\s+(?:get|reach|locate)|walk|walking|shuttle|keke|from\s+.+\s+to|map|where\s+is\s+(?:my|the)?\s*(?:[a-z0-9\s-]{2,24}))\b/.test(
      combinedLower
    );

  const wantsPlaces =
    wantsExplicitNav
      ? !(wantsMarket || wantsMaterials) || hasPlaceEntity
      : hasPlaceEntity && !wantsMarket && !wantsMaterials;

  const asksExplicitSchedule = /\b(timetable|schedule|when\s+is|today|tomorrow|monday|tuesday|wednesday|thursday|friday|lecturer|units?|registered\s+courses?|what\s+class|class(?:es)?\s+(?:today|tomorrow|on))\b/.test(
    combinedLower
  );
  const asksSchedulePhrase = /\bmy\s+(?:courses?|classes?|lectures?)\b/.test(combinedLower);
  const courseMatch = combinedForContext.match(/\b([A-Za-z]{3}\s*\d{3})\b/);
  const courseCode = courseMatch ? courseMatch[1].toUpperCase() : undefined;

  const wantsTimetable =
    asksExplicitSchedule ||
    (!wantsMaterials && !wantsPlaces && !wantsMarket && (asksSchedulePhrase || Boolean(courseCode)));
  const wantsScheduleCard =
    wantsTimetable &&
    (!wantsPlaces || /\b(timetable|schedule|courses?|all\s+classes)\b/.test(lower));

  const wantsClassVenueNav =
    wantsPlaces &&
    (/\b(timetable|my\s+(?:next\s+)?(?:class|lecture|hall|venue)|class\s+venue|lecture\s+hall)\b/.test(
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
    wantsMaterials,
    wantsPlaces,
    wantsClassVenueNav,
    wantsMarket,
    wantsEvents,
    wantsTodayOverview,
    maxPriceNaira,
    day,
    courseCode,
  };
}

async function emitToolResult(writer, toolName, input, output) {
  const toolCallId = `call_${toolName}_${Math.random().toString(36).slice(2, 9)}`;
  writer.write({ type: "tool-input-available", toolCallId, toolName, input });
  writer.write({ type: "tool-output-available", toolCallId, output });
  return output;
}

function writeAssistantText(writer, text) {
  const textId = `txt_${Math.random().toString(36).slice(2, 10)}`;
  writer.write({ type: "text-start", id: textId });
  writer.write({ type: "text-delta", id: textId, delta: text });
  writer.write({ type: "text-end", id: textId });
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
        : "Hi! Ask me anything specific on campus — like directions to **ACAD**, **JAO 2**, or **ELT**, your **CSC 301** time/notes, or food prices at **Delightsome**."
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
      "Ask me something specific like **\"Where is JAO 2?\"**, **\"When is CSC 301?\"**, **\"Find CSC 301 past questions\"**, or **\"Where can I buy rice?\"**."
    );
    return;
  }

  let timetableResult = null;
  if (intent.wantsTimetable || intent.wantsClassVenueNav || intent.wantsTodayOverview) {
    timetableResult = await tools.getMyTimetableAndCourses.execute({
      day: intent.day,
      courseCode: intent.courseCode,
    });
    if (intent.wantsScheduleCard || (!intent.wantsPlaces && intent.wantsTimetable) || intent.wantsTodayOverview) {
      await emitToolResult(
        writer,
        "getMyTimetableAndCourses",
        { day: intent.day, courseCode: intent.courseCode },
        timetableResult
      );
    }
  }

  const timetableVenues =
    intent.wantsClassVenueNav && timetableResult?.slots?.length
      ? [...new Set(timetableResult.slots.map((s) => s.venue).filter(Boolean))]
      : [];

  const calls = [];
  if (intent.wantsMaterials) {
    calls.push(
      tools.searchCourseMaterials
        .execute({ query })
        .then((out) => emitToolResult(writer, "searchCourseMaterials", { query }, out))
        .then((out) => ({ kind: "materials", out }))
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

  const settled = await Promise.all(calls);
  if (timetableResult && (intent.wantsScheduleCard || (!intent.wantsPlaces && intent.wantsTimetable) || intent.wantsTodayOverview)) {
    settled.unshift({ kind: "timetable", out: timetableResult });
  }

  const sections = [];

  for (const { kind, out } of settled) {
    if (kind === "timetable") {
      const deptScope = [out.profile?.level && `${out.profile.level}L`, out.profile?.department]
        .filter(Boolean)
        .join(" · ");
      if (out.slots?.length === 1) {
        const s = out.slots[0];
        sections.push(
          `**${s.course}** meets **${s.day}, ${s.time}** at **${s.venue}**.`
        );
      } else if (out.slots?.length > 1) {
        const preview = out.slots
          .slice(0, 4)
          .map((s) => `- **${s.course}** — ${s.day} ${s.time} at **${s.venue}**`)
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
            : "Add your college, department, and level in **Profile** so I can look up your timetable."
        );
      }
    }

    if (kind === "places") {
      const classPrefix =
        intent.wantsClassVenueNav && timetableResult?.slots?.length
          ? timetableResult.slots
              .slice(0, 2)
              .map((s) => `**${s.course}** (${s.day} ${s.time}) is at **${s.venue}**.`)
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
          "I couldn't pinpoint that hall—try a code like **ACAD**, **JAO 2**, **NLT**, **ELT / COLENG**, **MP 01**, or **COLAMRUD**."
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
        sections.push("No uploaded course materials or past questions matched that yet.");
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
          ? combined.join("\n")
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
