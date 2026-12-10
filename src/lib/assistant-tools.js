import { tool } from "ai";
import { z } from "zod";
import { resolveCampusNavigation } from "@/lib/funaab-navigation";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1").replace(/\/+$/, "");

function unwrapList(data) {
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.results) ? data.results : [];
}

function formatNaira(kobo) {
  const naira = Math.round(Number(kobo || 0) / 100);
  return `₦${naira.toLocaleString("en-NG")}`;
}

function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2);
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

        if (bearerToken) {
          const ctx = await fetchBackendJson(
            `/academics/assistant-context/?q=${encodeURIComponent(query || "")}`,
            { bearerToken }
          );
          return {
            query,
            materials: ctx.materials || [],
          };
        }

        const listRes = await fetchBackendJson(
          `/academics/materials/?search=${encodeURIComponent(query || "")}&page_size=6`
        );
        return {
          query,
          materials: unwrapList(listRes).map((m) => ({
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
          })),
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

        const terms = tokenize(query);
        const maxKobo = typeof maxPriceNaira === "number" && maxPriceNaira > 0 ? maxPriceNaira * 100 : null;

        const businesses = unwrapList(bizRes)
          .map((b) => ({
            b,
            score: scoreMatch(
              terms,
              b.name,
              b.category,
              b.location,
              b.description,
              ...(b.preview_products || []).map((p) => p.name)
            ),
          }))
          .filter((x) => (terms.length ? x.score > 0 : true))
          .sort((a, b) => b.score - a.score)
          .slice(0, 4)
          .map(({ b }) => ({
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
            previewProducts: (b.preview_products || []).slice(0, 3).map((p) => ({
              name: p.name,
              price: formatNaira(p.price_kobo),
            })),
          }));

        const products = unwrapList(prodRes)
          .filter((p) => p.is_available && (maxKobo === null || Number(p.price_kobo) <= maxKobo))
          .map((p) => ({
            p,
            score: scoreMatch(
              terms,
              p.name,
              p.category,
              p.description,
              p.business_name,
              p.business_category,
              p.business_location
            ),
          }))
          .filter((x) => (terms.length ? x.score > 0 : true))
          .sort((a, b) => b.score - a.score || Number(a.p.price_kobo) - Number(b.p.price_kobo))
          .slice(0, 6)
          .map(({ p }) => ({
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

        const listings = unwrapList(listingRes)
          .filter((l) => maxKobo === null || Number(l.price_kobo) <= maxKobo)
          .map((l) => ({
            l,
            score: scoreMatch(terms, l.title, l.category, l.location, l.condition, l.seller_name),
          }))
          .filter((x) => (terms.length ? x.score > 0 : true))
          .sort((a, b) => b.score - a.score)
          .slice(0, 4)
          .map(({ l }) => ({
            id: l.id,
            title: l.title,
            price: formatNaira(l.price_kobo),
            condition: l.condition,
            location: l.location,
            sellerName: l.seller_name,
            phone: l.phone,
          }));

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
          fetchBackendJson("/events/?page_size=30", { bearerToken }),
          fetchBackendJson("/announcements/?page_size=20", { bearerToken }),
        ]);

        const terms = tokenize(query);
        const events = unwrapList(eventsRes)
          .map((e) => ({
            e,
            score: scoreMatch(terms, e.title, e.category, e.venue, e.description, e.date_label),
          }))
          .filter((x) => (terms.length ? x.score > 0 : true))
          .sort((a, b) => b.score - a.score)
          .slice(0, 5)
          .map(({ e }) => ({
            id: e.id,
            title: e.title,
            category: e.category,
            dateLabel: e.date_label,
            venue: e.venue,
            priceLabel: e.price_label,
          }));

        const announcements = unwrapList(noticesRes)
          .map((a) => ({
            a,
            score: scoreMatch(terms, a.title, a.source, a.tag, a.body),
          }))
          .filter((x) => (terms.length ? x.score > 0 : true))
          .sort((a, b) => b.score - a.score)
          .slice(0, 4)
          .map(({ a }) => ({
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

function detectIntent(text, recentMessages = []) {
  const raw = String(text || "");
  const lower = raw.toLowerCase();
  const isFollowUp = /\b(there|that\s+(?:hall|place|venue|room|building)|this\s+(?:hall|place|venue)|it)\b/.test(lower);
  const combinedForContext = isFollowUp ? `${raw} ${extractRecentContextText(recentMessages)}` : raw;
  const combinedLower = combinedForContext.toLowerCase();

  const wantsNavigationWords =
    /\b(navigate|navigation|directions?|route|way\s+to|how\s+(?:do\s+i|to)\s+(?:get|reach|find|go|locate)|walk|shuttle|keke|where|find|locate|from\s+.+\s+to|map|acad|jao|jja|nlt|elt|eng[-\s]?aud|mpb|mpl|mp\s*0?[1-3]|rc\s*-?\d+|a\s*\d{3}|cents|motion\s+ground|library|nimbe|cbt|ict|coleng|colamrud|colcomps|colbios|colphys|colerm|colplant|colanim|colfhec|colends|colvet|sub|gate|obasanjo|oyewole|salako|auditorium|theatre|complex|building|venue|hall|halls|room|lab)\b/.test(
      combinedLower
    );

  const wantsTimetable = /\b(class|classes|lecture|lectures|timetable|schedule|course|courses|today|tomorrow|monday|tuesday|wednesday|thursday|friday|unit|units|lecturer)\b/.test(
    combinedLower
  );
  const wantsMaterials = /\b(material|materials|note|notes|slide|slides|past\s+question|pq|pdf|handout|assignment|study|exam|summarize|summary|explain|csc|mth|phy|chm|cos|gns|ets|abe|cve)\b/.test(
    lower
  );
  const wantsPlaces = wantsNavigationWords;
  const wantsMarket = /\b(food|eat|rice|shawarma|suya|buy|shop|vendor|store|market|marketplace|price|cheap|under|budget|delightsome|drink|phone|laptop|calculator|book|listing)\b/.test(
    lower
  );
  const wantsEvents = /\b(event|events|announcement|announcements|notice|notices|news|happening|upcoming|summit|hackathon|orientation)\b/.test(
    lower
  );
  const wantsTodayOverview = /\b(my\s+day|overview|help|what\s+can\s+you)\b/.test(lower);

  const budgetMatch = lower.match(/(?:under|below|max|less\s+than)\s*₦?\s*(\d[\d,]*)/i);
  const maxPriceNaira = budgetMatch ? Number(budgetMatch[1].replace(/,/g, "")) : undefined;

  const weekdayMatch = lower.match(/\b(today|tomorrow|monday|tuesday|wednesday|thursday|friday)\b/);
  const day = weekdayMatch ? weekdayMatch[1] : undefined;

  const courseMatch = combinedForContext.match(/\b([A-Za-z]{3}\s*\d{3})\b/);
  const courseCode = courseMatch ? courseMatch[1].toUpperCase() : undefined;

  const wantsClassVenueNav =
    wantsPlaces && (wantsTimetable || /\b(my\s+(?:next\s+)?(?:class|lecture|hall|venue)|class\s+venue)\b/.test(combinedLower));

  return {
    effectiveQuery: isFollowUp ? combinedForContext : raw,
    wantsTimetable,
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

/**
 * Deterministic FUNAAB retrieval assistant used cleanly when no funded AI Gateway
 * key/credits are active yet (or if the gateway denies auth/credits). Executes the
 * exact same campus tools and streams structured markdown + UI tool cards.
 */
export async function runCampusRetrievalFallback({ query, recentMessages = [], tools, writer }) {
  const intent = detectIntent(query, recentMessages);
  const matchedAny =
    intent.wantsTimetable ||
    intent.wantsMaterials ||
    intent.wantsPlaces ||
    intent.wantsMarket ||
    intent.wantsEvents;

  let timetableResult = null;
  if (intent.wantsTimetable || intent.wantsClassVenueNav || intent.wantsTodayOverview || !matchedAny) {
    timetableResult = await tools.getMyTimetableAndCourses
      .execute({ day: intent.day, courseCode: intent.courseCode })
      .then((out) =>
        emitToolResult(
          writer,
          "getMyTimetableAndCourses",
          { day: intent.day, courseCode: intent.courseCode },
          out
        )
      );
  }

  const timetableVenues =
    intent.wantsClassVenueNav && timetableResult?.slots?.length
      ? [...new Set(timetableResult.slots.map((s) => s.venue).filter(Boolean))]
      : [];

  const calls = [];
  if (intent.wantsMaterials || (intent.courseCode && !intent.wantsPlaces)) {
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
  if (intent.wantsMarket || (intent.wantsTodayOverview && !matchedAny)) {
    calls.push(
      tools.searchMarketplace
        .execute({ query, maxPriceNaira: intent.maxPriceNaira })
        .then((out) => emitToolResult(writer, "searchMarketplace", { query, maxPriceNaira: intent.maxPriceNaira }, out))
        .then((out) => ({ kind: "market", out }))
    );
  }
  if (intent.wantsEvents || intent.wantsTodayOverview || !matchedAny) {
    calls.push(
      tools.getCampusEventsAndNotices
        .execute({ query: matchedAny ? query : "" })
        .then((out) => emitToolResult(writer, "getCampusEventsAndNotices", { query: matchedAny ? query : "" }, out))
        .then((out) => ({ kind: "events", out }))
    );
  }

  const settled = await Promise.all(calls);
  if (timetableResult) {
    settled.unshift({ kind: "timetable", out: timetableResult });
  }
  const sections = [];

  for (const { kind, out } of settled) {
    if (kind === "timetable") {
      const deptScope = [out.profile?.level && `${out.profile.level} Level`, out.profile?.department, out.profile?.college_id]
        .filter(Boolean)
        .join(" · ");
      if (out.slots?.length) {
        const preview = out.slots
          .slice(0, 5)
          .map((s) => `- **${s.day} (${s.time})** — ${s.course} at **${s.venue}**`)
          .join("\n");
        sections.push(
          `**Timetable${out.dayFilter ? ` (${out.dayFilter})` : ""}**${deptScope ? ` for ${deptScope}` : ""}:\n${preview}`
        );
      } else if (out.courses?.length) {
        const courseList = out.courses
          .slice(0, 5)
          .map((c) => `- **${c.code}** — ${c.title} (${c.units} units)`)
          .join("\n");
        sections.push(`**Registered Courses**${deptScope ? ` (${deptScope})` : ""}:\n${courseList}`);
      } else if (!intent.wantsPlaces) {
        sections.push(
          deptScope
            ? `No published timetable slots matched ${deptScope}${out.dayFilter ? ` on ${out.dayFilter}` : ""} yet.`
            : "Update your college, department, and level in Profile so I can tailor your timetable."
        );
      }
    }

    if (kind === "places") {
      const lines = [];
      if (out.roomHints?.length) {
        lines.push(...out.roomHints.map((hint) => `- ${hint}`));
      }
      if (out.places?.length) {
        for (const p of out.places.slice(0, 3)) {
          const stepSummary = p.steps?.length ? p.steps.join(" ") : p.note;
          lines.push(
            `- **${p.name}** (${p.zone || p.category}) — **Shuttle:** ${p.shuttleStop}. ${stepSummary}`
          );
        }
      }
      sections.push(
        lines.length
          ? `**FUNAAB Lecture Hall & Campus Navigation${out.originName ? ` (from ${out.originName})` : ""}**:\n${lines.join("\n")}`
          : "I couldn't match a specific hall name—try mentioning codes like **ACAD**, **JAO 1–3**, **NLT**, **ELT / COLENG**, **MPB / MP 01**, **COLAMRUD**, or a course code like **CSC 301**."
      );
    }

    if (kind === "materials") {
      if (out.materials?.length) {
        const lines = out.materials
          .slice(0, 3)
          .map((m) => `- **${m.course_code} — ${m.title}** (${m.kind}): ${m.excerpt}`)
          .join("\n");
        sections.push(`**Course Materials & Past Questions**:\n${lines}`);
      } else {
        sections.push("No uploaded course materials or past questions matched that search yet.");
      }
    }

    if (kind === "market") {
      const bizLines = (out.businesses || [])
        .slice(0, 3)
        .map((b) => `- **${b.name}** (${b.category} · ${b.location}) — ${b.isOpen ? "Open" : "Closed"} · ${b.hours}`);
      const prodLines = (out.products || [])
        .slice(0, 4)
        .map((p) => `- **${p.name}** — **${p.price}** at ${p.businessName}`);
      const listLines = (out.listings || [])
        .slice(0, 3)
        .map((l) => `- **${l.title}** — **${l.price}** (${l.condition} · ${l.location || "Campus"})`);
      const combined = [...prodLines, ...bizLines, ...listLines];
      sections.push(
        combined.length
          ? `**Campus Marketplace Matches**:\n${combined.join("\n")}`
          : "No marketplace products, vendors, or student listings matched your query."
      );
    }

    if (kind === "events") {
      const evLines = (out.events || []).slice(0, 3).map((e) => `- **${e.title}** (${e.dateLabel} · ${e.venue})`);
      const annLines = (out.announcements || []).slice(0, 2).map((a) => `- **${a.title}** (${a.source})`);
      if (evLines.length || annLines.length) {
        sections.push(`**Events & Notices**:\n${[...evLines, ...annLines].join("\n")}`);
      }
    }
  }

  const finalText =
    sections.join("\n\n") ||
    "I can guide you to FUNAAB lecture halls (ACAD, JAO 1–3, NLT, ELT/COLENG, MPB, COLAMRUD, CENTS), look up your timetable, extract study PDFs, and search marketplace vendors. Try asking where any hall or class is!";

  const textId = `txt_${Math.random().toString(36).slice(2, 10)}`;
  writer.write({ type: "text-start", id: textId });
  writer.write({ type: "text-delta", id: textId, delta: finalText });
  writer.write({ type: "text-end", id: textId });
}
