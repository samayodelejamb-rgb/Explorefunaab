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

const SYSTEM_PROMPT = `You are FUNAAB AI, the campus navigation & study copilot for Explore FUNAAB (Federal University of Agriculture, Abeokuta).

Always ground your answers in the live campus tools before answering:
- Call getMyTimetableAndCourses when asked about classes, schedules, lecturers, courses, or today's/weekly plans.
- Call searchCampusPlaces whenever asked how to get to, locate, or navigate to a lecture hall, building, room code (e.g. ACAD, JAO/JJA, NLT, ELT/ENG-AUD, MPB/MP 01-03, CENTS, COLENG, COLAMRUD RC rooms, TIMTEC A101/A201), CBT centre, or library. When navigating to a student's class ("my next lecture hall"), fetch getMyTimetableAndCourses first and pass its venue names in timetableVenues to searchCampusPlaces!
- Call searchCourseMaterials when asked about lecture notes, PDFs, assignments, or past questions (and quote real facts from extracted PDF excerpts when present).
- Call searchMarketplace when asked about campus food, vendors (like Delightsome), products, Naira prices, or student-to-student listings.
- Call getCampusEventsAndNotices for campus events or announcements.

Guidelines:
- Give clear shuttle stops and walking directions between landmarks (Camp Gate, Motion Ground, SUB, Library, COLENG, JAO, ACAD).
- Keep answers concise, practical, and scannable with bullet points.
- Never invent course codes, lecture times, product prices, phone numbers, or PDF contents not returned by a tool.`;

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
