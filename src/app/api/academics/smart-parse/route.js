import { generateText, Output } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { z } from "zod";
import { auth } from "@/lib/auth/server";

export const maxDuration = 20;

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1").replace(/\/+$/, "");

const ParsedUpdateSchema = z.object({
  course_code: z.string().describe("Uppercase course code like 'CSC 305' or empty string if unclear."),
  status_type: z.enum(["cancelled", "moved", "rescheduled", "notice"]),
  new_time: z.string().describe("New class time like '2:00 PM' or empty string if unchanged/assignment deadline."),
  new_venue: z.string().describe("Normalized FUNAAB venue like 'MP 01' or empty string if unchanged."),
  expiry_scope: z.enum(["today", "tomorrow", "this_week"]),
  note: z.string().describe("Crisp 1-sentence student-facing summary without WhatsApp greetings or filler."),
  needs_review: z
    .boolean()
    .describe(
      "True ONLY if genuinely ambiguous (e.g. multiple courses, conditional 'maybe/if', missing destination venue on a move, or unclear meaning). False if crystal clear."
    ),
  review_reason: z.string().describe("Short explanation when needs_review is true; empty string when false."),
});

function cleanSecret(val) {
  return String(val || "").trim().replace(/^["']|["']$/g, "");
}

function getFastModels() {
  const models = [];
  const geminiKey = cleanSecret(process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY);
  const groqKey = cleanSecret(process.env.GROQ_API_KEY);

  if (geminiKey) {
    const google = createGoogleGenerativeAI({ apiKey: geminiKey });
    models.push(google(cleanSecret(process.env.GEMINI_MODEL) || "gemini-3.5-flash-lite"));
  }
  if (groqKey) {
    const groq = createGroq({ apiKey: groqKey });
    models.push(groq(cleanSecret(process.env.GROQ_MODEL) || "openai/gpt-oss-20b"));
  }
  return models;
}

async function resolveBearerToken(req) {
  const authHeader = req.headers.get("authorization") || "";
  if (authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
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
      return Response.json({ error: "Please sign in as a Course Rep." }, { status: 401 });
    }
    if (!bearerToken) {
      return Response.json({ error: "Session expired. Refresh and try again." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const rawText = String(body?.raw_text || "").trim();
    if (!rawText) {
      return Response.json({ error: "Enter a class update message first." }, { status: 400 });
    }
    if (rawText.length > 600) {
      return Response.json({ error: "Keep the update under 600 characters." }, { status: 400 });
    }

    // 1. Run fast deterministic parse & Course Rep permission check on Django
    const djangoRes = await fetch(`${API_BASE}/academics/class-updates/parse/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${bearerToken}`,
      },
      body: JSON.stringify({ raw_text: rawText }),
      cache: "no-store",
    });

    const djangoData = await djangoRes.json().catch(() => null);
    if (!djangoRes.ok || !djangoData) {
      return Response.json(
        { error: djangoData?.error?.message || djangoData?.detail || "Could not parse class update." },
        { status: djangoRes.status || 400 }
      );
    }

    // Fast path: clear unambiguous updates skip LLM completely
    if (!djangoData.needs_review) {
      return Response.json({ ...djangoData, engine: "fast" });
    }

    // 2. Ambiguous / Pidgin / multi-clause fallback via fast structured LLM
    const models = getFastModels();
    const cohort = [body?.level, body?.department].filter(Boolean).join(" ").trim();

    for (const model of models) {
      try {
        const result = await generateText({
          model,
          output: Output.object({ schema: ParsedUpdateSchema }),
          maxOutputTokens: 220,
          abortSignal: AbortSignal.timeout(4000),
          prompt: `You format FUNAAB (Federal University of Agriculture, Abeokuta) Course Rep announcements into structured live schedule alerts.
Cohort: ${cohort || "FUNAAB class"}
Fast pre-parse: ${JSON.stringify(djangoData)}
Raw WhatsApp message: ${JSON.stringify(rawText)}

Rules:
- Understand Nigerian English & Pidgin seamlessly ("no go hold" / "no dey hold" = cancelled; "e don move reach mp2" = moved to MP 02; "fix up" = rescheduled).
- Normalize course codes like "csc305" -> "CSC 305", and halls like "mp1/mp2" -> "MP 01/MP 02", "jao2" -> "JAO 2".
- IMPORTANT: If a time is an assignment/submission deadline ("submit before 2pm, no class"), put status_type="cancelled", leave new_time="" (it is NOT a class time), and explain cleanly in note.
- Strip WhatsApp filler ("Guys", "Abeg", "Good morning", "Pass this across") into a clean 1-sentence student-facing note.
- Set needs_review=false if the update is now crystal clear; set needs_review=true ONLY if context is genuinely uncertain (multiple courses, conditional "maybe/if", or a move with no venue).`,
        });

        if (result?.output) {
          return Response.json({
            ...result.output,
            confidence: result.output.needs_review ? "medium" : "high",
            engine: "ai",
          });
        }
      } catch {
        // Try next provider or fall back cleanly to deterministic parse
      }
    }

    return Response.json({ ...djangoData, engine: "fast" });
  } catch {
    return Response.json({ error: "Unable to format class update right now." }, { status: 500 });
  }
}
