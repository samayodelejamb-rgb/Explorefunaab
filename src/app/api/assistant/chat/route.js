import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
} from "ai";
import { auth } from "@/lib/auth/server";
import {
  buildFunaabTools,
  fetchBackendJson,
  runCampusRetrievalFallback,
} from "@/lib/assistant-tools";

export const maxDuration = 60;

const SYSTEM_PROMPT = `You are FUNAAB AI, the personal campus assistant for Explore FUNAAB (Federal University of Agriculture, Abeokuta).

Communication style:
- Be concise, natural, and direct like an AI assistant—NEVER behave like a search engine dumping every row from the database.
- On casual greetings or thanks ("hi", "hello", "thanks", "ok"), reply warmly in 1–2 sentences without calling any tools.
- Answer ONLY what the user asked in 2–5 short lines, focusing on the single best match (or 2–3 max only if ambiguous or explicitly asked to list/compare).
- Do NOT repeat card contents word-for-word in long bullet lists; give the clear answer and let attached action links handle Maps directions, calls, or PDF downloads.

Tool rules (use live tools before answering factual campus questions):
- getMyTimetableAndCourses: check the signed-in student's personalized courses, lecturers, and weekly slots. If they only ask how to get to their next/today's lecture hall, check their venue quietly first and pass it to searchCampusPlaces.
- searchMasterTimetable: search the official 2026/2027 First Semester TIMTEC v4.0 master timetable (1,375 slots across all 11 colleges, 100L–600L), Wednesday 2–6 PM Sports reserve, multi-section courses (e.g. GNS 111, MTS 105 (B)), or which classes hold in a venue (e.g. R 205, AUD III). Use whenever personal timetable lacks the course or the user asks campus-wide.
- searchCampusPlaces: locate lecture halls, buildings, or room codes (ACAD, JAO 1–3, NLT, ENG-AUD/ELT, Obasanjo GLR/ABE LR/MCE LR, MP 01–04/MPL, CENTS AUD, AUD I–III, COLAMRUD RC 102/202/203, COLBIOS A 101, COLERM A 105/A110/A201/A215, COLPLANT CPL & R 205/206, ANE I/II, PISAD AUD, ELBOG, MAHMOOD, 1000 CAP LT, CBT/ICT, Nimbe Adedipe Library) with capacity/floor and Maps links.
- searchCourseMaterials: find lecture notes, PDFs, or past questions and quote real extracted excerpts.
- searchMarketplace: find FUNAAB vendors (e.g. Delightsome), food/items, exact Naira prices, or student listings.
- getCampusEventsAndNotices: check upcoming campus events or announcements.
- Never invent course codes, lecture times, prices, phone numbers, coordinates, or PDF contents not returned by a tool.`;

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

    const recentMessages = incomingMessages.slice(-14);
    const lastUserText = extractLastUserText(recentMessages);
    const tools = buildFunaabTools({ bearerToken });

    const hasAiGatewayAuth = Boolean(
      process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN
    );
    const modelId = process.env.AI_GATEWAY_MODEL || "google/gemini-2.5-flash";

    const stream = createUIMessageStream({
      execute: async ({ writer }) => {
        writer.write({ type: "start" });
        writer.write({ type: "start-step" });

        let usedLlmSynthesis = false;

        if (hasAiGatewayAuth) {
          try {
            const result = streamText({
              model: modelId,
              system: SYSTEM_PROMPT,
              messages: await convertToModelMessages(recentMessages),
              tools,
              stopWhen: isStepCount(5),
            });

            const uiStream = toUIMessageStream({
              stream: result.stream,
              tools,
              sendStart: false,
              sendFinish: false,
            });
            const reader = uiStream.getReader();
            let emittedContent = false;

            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              if (!value) continue;

              if (value.type === "error" && !emittedContent) {
                await reader.cancel().catch(() => {});
                break;
              }

              if (!emittedContent && value.type === "start-step") {
                continue;
              }

              if (
                value.type === "text-delta" ||
                value.type === "tool-input-available" ||
                value.type === "tool-output-available"
              ) {
                emittedContent = true;
                usedLlmSynthesis = true;
              }
              writer.write(value);
            }
          } catch {
            // Fall through cleanly to Campus Retrieval mode when gateway credentials/credits are absent.
          }
        }

        if (!usedLlmSynthesis) {
          await runCampusRetrievalFallback({
            query: lastUserText,
            recentMessages,
            tools,
            writer,
          });
        }

        writer.write({ type: "finish-step" });
        writer.write({ type: "finish", finishReason: "stop" });
      },
      onError: () => "FUNAAB AI hit an unexpected issue while looking that up. Please try again.",
    });

    return createUIMessageStreamResponse({ stream });
  } catch {
    return Response.json({ error: "Unable to process assistant request." }, { status: 500 });
  }
}
