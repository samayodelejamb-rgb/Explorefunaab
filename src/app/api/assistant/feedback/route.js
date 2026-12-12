import { auth } from "@/lib/auth/server";
import { fetchBackendJson } from "@/lib/assistant-tools";

const ALLOWED_RATINGS = new Set(["up", "down"]);

function clip(value, maxLen) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, maxLen);
}

/**
 * Records student thumbs-up / thumbs-down accuracy feedback on FUNAAB AI replies
 * into server logs so inaccurate campus venues, times, or prices are surfaced fast.
 */
export async function POST(req) {
  try {
    const authHeader = req.headers.get("authorization") || "";
    const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const { data: sessionData } = await auth.getSession().catch(() => ({ data: null }));

    let verifiedUser = sessionData?.user || null;
    if (!verifiedUser && bearerToken) {
      try {
        verifiedUser = await fetchBackendJson("/me/", { bearerToken });
      } catch {
        verifiedUser = null;
      }
    }

    if (!verifiedUser) {
      return Response.json({ error: "Sign in to submit assistant feedback." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const rating = body?.rating;
    if (!ALLOWED_RATINGS.has(rating)) {
      return Response.json({ error: "Invalid feedback rating." }, { status: 400 });
    }

    const payload = {
      rating,
      messageId: clip(body?.messageId, 80),
      reason: clip(body?.reason, 140),
      prompt: clip(body?.prompt, 240),
      reply: clip(body?.reply, 360),
      userEmail: verifiedUser?.email ? clip(verifiedUser.email, 80) : null,
      at: new Date().toISOString(),
    };

    if (rating === "down") {
      console.warn("[FUNAAB AI FEEDBACK:DOWN]", JSON.stringify(payload));
    } else {
      console.info("[FUNAAB AI FEEDBACK:UP]", JSON.stringify({ messageId: payload.messageId, at: payload.at }));
    }

    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Unable to record feedback." }, { status: 500 });
  }
}
