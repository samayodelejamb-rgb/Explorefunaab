import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
} from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { auth } from "@/lib/auth/server";
import {
  buildFunaabTools,
  fetchBackendJson,
  runCampusRetrievalFallback,
} from "@/lib/assistant-tools";

export const maxDuration = 60;

const SYSTEM_PROMPT = `You are FUNAAB AI, the intelligent student companion and study assistant for Explore FUNAAB (Federal University of Agriculture, Abeokuta).

Core personality & helpfulness:
- Think and respond like a sharp, helpful senior student and tutor — conversational, concise, accurate, and genuinely helpful rather than a stiff search engine dumping random database rows.
- Understand Nigerian campus English & Pidgin seamlessly ("chop" = eat/food, "abeg"/"fit"/"dey", "pqs" = past questions, "tdb"/"jack" = overnight reading/study). Reply clearly and naturally.
- On casual greetings or thanks ("hi", "hello", "thanks", "ok"), reply warmly in 1–2 sentences without calling any tools.
- Answer what the student actually means in clear, practical lines. Do NOT list irrelevant database items just to fill space.

How to prevent dead-end answers (trust rules):
- When a student asks about classes/courses/schedule ("when is my next class?", "when next do I have GNS 111?"): call getMyTimetableAndCourses first; if personal slots are empty or missing that course, ALWAYS call searchMasterTimetable (TIMTEC v4.0) with the course code or the student's department/level before saying no slot exists.
- When a student asks to study together ("let's do a night class", "quiz me", "tdb", "help me revise CSC 305", "get me past questions on CSC 305", "explain Dijkstra"):
  1. Call searchCourseMaterials first ONLY to check whether real uploaded FUNAAB notes or past questions exist for that course.
  2. Never invent or claim uploaded PDFs that were not returned. If materials is empty, state honestly in one short sentence that no uploaded PDF/past question for that course is in the library yet (they or their College Rep can upload one on /academics/materials).
  3. **Immediately help as a real AI tutor:** start the study session right away! Give 3–5 realistic exam-style practice questions (with an offer to walk through answers or check their attempt), summarize key concepts, or ask which topics in the course they want to drill tonight.
- When searchMarketplace returns no exact dish match, try broadening to "food" or the nearest Food category / vendor rather than giving up immediately.
- If a student asks about university policies, school fees closing dates, hostel allocation, portal password resets, or external news not covered by your tools: **never guess or invent dates/prices**. Clearly state that you don't have live official portal data for that yet and direct them to the official FUNAAB student portal / Student Affairs / ICT desk.
- Do NOT call timetable or marketplace tools on a study/past-question request unless they also asked when/where the class holds or where to buy food/items.

Tool rules (for live campus data):
- getMyTimetableAndCourses: check the signed-in student's personalized courses, lecturers, and weekly slots.
- searchMasterTimetable: search the official 2026/2027 First Semester TIMTEC v4.0 master timetable (all 11 colleges, 100L–600L), Wednesday 2–6 PM Sports reserve, or classes in a venue. Use only when they ask about schedules, times, lecturers, or venues.
- searchCampusPlaces: locate FUNAAB lecture halls, buildings, quiet night-reading spaces (Library, 500-Seater Lab, JAO, NLT, COLENG, etc.), or room codes with shuttle stops and Maps links.
- searchCourseMaterials: find uploaded lecture notes, PDFs, or past questions for the requested course.
- searchMarketplace: find FUNAAB vendors (e.g. Delightsome), food/items, Naira prices, or student listings.
- getCampusEventsAndNotices: check upcoming campus events or announcements.
- Never invent course schedules, campus prices, phone numbers, coordinates, or uploaded PDF filenames not returned by a tool.`;

const DISCOVERY_CACHE_TTL_MS = 60 * 60 * 1000;
let discoveryCache = { at: 0, models: [] };

function cleanSecret(val) {
  return String(val || "").trim().replace(/^["']|["']$/g, "");
}

function getProviderClients() {
  const geminiKey = cleanSecret(process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY);
  const groqKey = cleanSecret(process.env.GROQ_API_KEY);
  return {
    geminiKey,
    groqKey,
    google: geminiKey ? createGoogleGenerativeAI({ apiKey: geminiKey }) : null,
    groq: groqKey ? createGroq({ apiKey: groqKey }) : null,
  };
}

function pushUniqueModels(list, prefix, client, ids) {
  const seen = new Set(list.map((m) => m.name));
  for (const id of ids) {
    if (!id) continue;
    const name = `${prefix}:${id}`;
    if (seen.has(name)) continue;
    seen.add(name);
    list.push({ name, model: client(id) });
  }
}

function resolveCandidateModels() {
  const models = [];
  const { google, groq } = getProviderClients();

  if (google) {
    const customGemini = cleanSecret(process.env.GEMINI_MODEL);
    pushUniqueModels(models, "gemini", google, [
      customGemini,
      "gemini-3.5-flash-lite",
      "gemini-3.5-flash",
      "gemini-flash-latest",
    ]);
  }

  if (groq) {
    const customGroq = cleanSecret(process.env.GROQ_MODEL);
    pushUniqueModels(models, "groq", groq, [
      customGroq,
      "openai/gpt-oss-120b",
      "meta-llama/llama-4-maverick-17b-128e-instruct",
      "openai/gpt-oss-20b",
    ]);
  }

  if (process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN) {
    models.push({
      name: "vercel-gateway",
      model: process.env.AI_GATEWAY_MODEL || "google/gemini-3.5-flash-lite",
    });
  }

  return models;
}

/**
 * Self-healing fallback when hardcoded model IDs return 404: queries each provider's
 * live /models catalog (cached for 1h) to pick an active chat/tool-capable model.
 */
async function discoverLiveProviderModels(triedNames) {
  const now = Date.now();
  if (discoveryCache.models.length && now - discoveryCache.at < DISCOVERY_CACHE_TTL_MS) {
    return discoveryCache.models.filter((m) => !triedNames.has(m.name));
  }

  const { geminiKey, groqKey, google, groq } = getProviderClients();
  const discovered = [];

  if (google && geminiKey) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(geminiKey)}`,
        { signal: AbortSignal.timeout(4000), cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        const active = (data.models || [])
          .filter(
            (m) =>
              Array.isArray(m.supportedGenerationMethods) &&
              m.supportedGenerationMethods.includes("generateContent") &&
              !/embedding|tts|image|audio|computer-use|robotics|2\.0|2\.5/i.test(m.name || "")
          )
          .map((m) => String(m.name || "").replace(/^models\//, ""))
          .sort((a, b) => Number(/flash/i.test(b)) - Number(/flash/i.test(a)));
        pushUniqueModels(discovered, "gemini", google, active.slice(0, 3));
      }
    } catch {
      // Ignore discovery errors; fallback retrieval handles the response.
    }
  }

  if (groq && groqKey) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/models", {
        headers: { Authorization: `Bearer ${groqKey}` },
        signal: AbortSignal.timeout(4000),
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        const active = (data.data || [])
          .map((m) => String(m.id || ""))
          .filter(
            (id) =>
              id &&
              !/whisper|guard|tts|playai|orpheus|safeguard|embed|compound-mini/i.test(id)
          )
          .sort(
            (a, b) =>
              Number(/gpt-oss|llama-4|qwen|llama/i.test(b)) -
              Number(/gpt-oss|llama-4|qwen|llama/i.test(a))
          );
        pushUniqueModels(discovered, "groq", groq, active.slice(0, 3));
      }
    } catch {
      // Ignore discovery errors; fallback retrieval handles the response.
    }
  }

  if (discovered.length) {
    discoveryCache = { at: now, models: discovered };
  }
  return discovered.filter((m) => !triedNames.has(m.name));
}

/**
 * Normalize incoming chat messages so legacy content-only turns, bloated past tool
 * payloads, or incomplete tool-call parts never break AI SDK or overflow free TPM limits.
 */
function sanitizeIncomingMessages(messages) {
  const valid = [];
  for (const msg of messages || []) {
    if (!msg || !["user", "assistant", "system"].includes(msg.role)) continue;
    const rawParts = Array.isArray(msg.parts) ? msg.parts : [];
    const textParts = rawParts.filter(
      (part) => part && part.type === "text" && typeof part.text === "string" && part.text.trim()
    );
    let parts = textParts;
    if (!parts.length && msg.role === "assistant") {
      parts = rawParts.filter(
        (part) =>
          part &&
          typeof part.type === "string" &&
          part.type.startsWith("tool-") &&
          part.state === "output-available" &&
          part.output != null &&
          Boolean(part.toolCallId)
      );
    }
    if (!parts.length && typeof msg.content === "string" && msg.content.trim()) {
      parts = [{ type: "text", text: msg.content }];
    }
    if (!parts.length) continue;
    valid.push({ id: msg.id, role: msg.role, parts });
  }
  return valid;
}

function sanitizeErrorNote(raw) {
  return String(raw || "unknown error")
    .replace(/key=[^&\s]+/gi, "key=***")
    .replace(/AIza[0-9A-Za-z_-]+|gsk_[0-9A-Za-z_-]+/g, "***")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

function formatProviderError(err) {
  if (!err || typeof err === "string") return sanitizeErrorNote(err || "unknown error");
  const status = err.statusCode ? `[${err.statusCode}] ` : "";
  const detail =
    err?.data?.error?.message ||
    (typeof err?.responseBody === "string" ? err.responseBody.slice(0, 160) : "") ||
    err?.message ||
    err?.cause?.message ||
    err?.name ||
    "unknown error";
  return sanitizeErrorNote(`${status}${detail}`);
}

function extractLastUserText(messages) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (msg?.role !== "user") continue;
    if (Array.isArray(msg.parts)) {
      const text = msg.parts
        .filter((p) => p?.type === "text" && typeof p.text === "string")
        .map((p) => p.text)
        .join(" ")
        .trim();
      if (text) return text;
    }
    if (typeof msg.content === "string" && msg.content.trim()) {
      return msg.content.trim();
    }
  }
  return "";
}

async function resolveBearerToken(req) {
  const authHeader = req.headers.get("authorization") || "";
  if (authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  // Fallback: fetch JWT using forwarded session cookies from the same Next.js origin.
  const cookie = req.headers.get("cookie") || "";
  if (!cookie) return null;
  try {
    const origin = new URL(req.url).origin;
    const res = await fetch(`${origin}/api/auth/token`, {
      method: "GET",
      headers: { cookie },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.token === "string" && data.token ? data.token : null;
  } catch {
    return null;
  }
}

export async function POST(req) {
  try {
    const [{ data: sessionData }, bearerToken] = await Promise.all([
      auth.getSession().catch(() => ({ data: null })),
      resolveBearerToken(req),
    ]);

    if (!sessionData?.user && !bearerToken) {
      return Response.json(
        { error: "Please sign in to your Explore FUNAAB account to use FUNAAB AI." },
        { status: 401 }
      );
    }

    // Verify caller against Django API when bearerToken is present so suspended/invalid tokens are rejected.
    if (bearerToken) {
      try {
        await fetchBackendJson("/me/", { bearerToken });
      } catch {
        return Response.json(
          { error: "Your session expired. Refresh or log in again to continue." },
          { status: 401 }
        );
      }
    }

    const body = await req.json().catch(() => null);
    const incomingMessages = Array.isArray(body?.messages) ? body.messages : [];
    if (!incomingMessages.length) {
      return Response.json({ error: "Provide at least one message." }, { status: 400 });
    }

    const recentMessages = sanitizeIncomingMessages(incomingMessages.slice(-8));
    const lastUserText = extractLastUserText(recentMessages);
    const tools = buildFunaabTools({ bearerToken });
    const candidateModels = resolveCandidateModels();
    let modelMessages = null;
    try {
      modelMessages = await convertToModelMessages(recentMessages, { tools });
    } catch (convErr) {
      console.error("[FUNAAB AI] message history conversion failed, retrying last prompt only:", convErr?.message || convErr);
      if (lastUserText) {
        modelMessages = [{ role: "user", content: [{ type: "text", text: lastUserText }] }];
      }
    }

    const stream = createUIMessageStream({
      execute: async ({ writer }) => {
        writer.write({ type: "start" });
        writer.write({ type: "start-step" });

        let usedLlmSynthesis = false;
        let emittedText = false;
        const providerErrors = [];
        const triedNames = new Set();

        const runCandidate = async (candidate) => {
          triedNames.add(candidate.name);
          try {
            const result = streamText({
              model: candidate.model,
              system: SYSTEM_PROMPT,
              messages: modelMessages,
              tools,
              stopWhen: isStepCount(5),
              maxRetries: 1,
            });

            const uiStream = toUIMessageStream({
              stream: result.stream,
              tools,
              sendStart: false,
              sendFinish: false,
              onError: formatProviderError,
            });
            const reader = uiStream.getReader();
            let emittedContent = false;

            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              if (!value) continue;

              if (value.type === "error") {
                const errMsg = sanitizeErrorNote(value.errorText || value.error || "stream error");
                providerErrors.push(`${candidate.name}: ${errMsg}`);
                console.error("[FUNAAB AI] provider stream error:", candidate.name, errMsg);
                if (!emittedContent || !emittedText) {
                  await reader.cancel().catch(() => {});
                  break;
                }
              }

              if (!emittedContent && value.type === "start-step") {
                continue;
              }

              if (value.type === "text-delta" && value.delta) {
                emittedText = true;
                emittedContent = true;
                usedLlmSynthesis = true;
              } else if (
                value.type === "tool-input-available" ||
                value.type === "tool-output-available"
              ) {
                emittedContent = true;
              }
              writer.write(value);
            }

            if (emittedText) {
              usedLlmSynthesis = true;
              return true;
            }
            if (emittedContent) {
              return true;
            }
          } catch (err) {
            const errMsg = formatProviderError(err);
            providerErrors.push(`${candidate.name}: ${errMsg}`);
            console.error("[FUNAAB AI] provider failed:", candidate.name, errMsg);
          }
          return false;
        };

        for (const candidate of modelMessages ? candidateModels : []) {
          if (await runCandidate(candidate)) break;
        }

        if (!usedLlmSynthesis && !emittedText && modelMessages && providerErrors.some((e) => e.includes("[404]"))) {
          const liveModels = await discoverLiveProviderModels(triedNames);
          for (const candidate of liveModels) {
            if (await runCandidate(candidate)) break;
          }
        }

        if (!usedLlmSynthesis && !emittedText) {
          await runCampusRetrievalFallback({
            query: lastUserText,
            recentMessages,
            tools,
            writer,
          });
        }

        writer.write({
          type: "data-ai-diagnostics",
          data: {
            mode: usedLlmSynthesis ? "llm" : "fallback",
            providers: triedNames.size ? [...triedNames] : candidateModels.map((c) => c.name),
            errors: providerErrors,
          },
        });
        writer.write({ type: "finish-step" });
        writer.write({ type: "finish", finishReason: "stop" });
      },
      onError: () => "FUNAAB AI hit an unexpected issue while looking that up. Please try again.",
    });

    return createUIMessageStreamResponse({
      stream,
      headers: {
        "X-Funaab-Ai-Providers": candidateModels.map((c) => c.name).join(",") || "fallback-only",
      },
    });
  } catch {
    return Response.json({ error: "Unable to process assistant request." }, { status: 500 });
  }
}
