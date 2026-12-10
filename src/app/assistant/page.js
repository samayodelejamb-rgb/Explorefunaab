"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import {
  ArrowDown,
  RotateCcw,
  SendHorizontal,
  Sparkles,
  Square,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { AssistantToolPart, FormattedAssistantText } from "@/components/assistant/assistant-cards";
import { ComingSoonPage } from "@/components/coming-soon";
import { PageHeader } from "@/components/page-header";
import { StatusBanner } from "@/components/status-banner";
import { getAuthToken } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { FEATURES } from "@/lib/features";

const STARTER_PROMPTS = [
  {
    title: "Navigate to my next lecture hall",
    prompt: "How do I navigate to my lecture hall from my timetable today?",
  },
  {
    title: "Hall directions from Camp Gate",
    prompt: "How do I get from Camp Gate to JAO 2, ACAD, or COLENG (ELT)?",
  },
  {
    title: "Study & past questions",
    prompt: "Find lecture notes and past questions matching my courses.",
  },
  {
    title: "Food & vendors",
    prompt: "Where can I buy affordable food or rice near FUNAAB gate right now?",
  },
];

function extractPlainUserText(message) {
  if (!Array.isArray(message?.parts)) return "";
  return message.parts
    .filter((p) => p?.type === "text" && typeof p.text === "string")
    .map((p) => p.text)
    .join("");
}

export default function AssistantPage() {
  const { session } = useAuth();
  const [input, setInput] = useState("");
  const [showJumpToBottom, setShowJumpToBottom] = useState(false);

  const bottomSentinelRef = useRef(null);
  const logContainerRef = useRef(null);
  const inputRef = useRef(null);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/assistant/chat",
        credentials: "include",
        headers: async () => {
          const token = await getAuthToken();
          return token ? { Authorization: `Bearer ${token}` } : {};
        },
      }),
    []
  );

  const { messages, sendMessage, setMessages, stop, status, error, clearError } = useChat({
    transport,
  });

  const isStreaming = status === "submitted" || status === "streaming";

  useEffect(() => {
    const sentinel = bottomSentinelRef.current;
    const root = logContainerRef.current;
    if (!sentinel || !root || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowJumpToBottom(!entry.isIntersecting && messages.length > 0);
      },
      { root, threshold: 0.1 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [messages.length]);

  useEffect(() => {
    bottomSentinelRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, status]);

  if (!FEATURES.assistant) {
    return (
      <ComingSoonPage
        shell={AppShell}
        title="FUNAAB AI Assistant"
        message="Your smart campus copilot for timetables, course notes, vendors, and directions is coming soon."
      />
    );
  }

  function submitPrompt(textToSend) {
    const clean = String(textToSend || "").trim();
    if (!clean || isStreaming) return;
    if (error) clearError();
    sendMessage({ text: clean });
    setInput("");
    inputRef.current?.focus();
  }

  function handleReset() {
    if (isStreaming) stop();
    if (error) clearError();
    setMessages([]);
    inputRef.current?.focus();
  }

  const scopeBadge = [session?.college, session?.department, session?.level ? `${session.level}L` : ""]
    .filter(Boolean)
    .join(" · ");

  return (
    <AppShell>
      <PageHeader
        title="FUNAAB AI Assistant"
        subtitle="Ask about your timetable, uploaded PDF notes & past questions, campus places, and vendors"
        action={
          messages.length > 0 ? (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              New chat
            </button>
          ) : null
        }
      />

      <div className="mx-auto flex h-[calc(100dvh-13.5rem)] min-h-[28rem] max-w-4xl flex-col px-4 py-4 lg:h-[calc(100dvh-10rem)] lg:px-6">
        {scopeBadge && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brand-200 bg-brand-50/70 px-3.5 py-2 text-xs text-brand-700">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Personalizing answers for <strong>{scopeBadge}</strong>
            </span>
            <span className="text-[11px] text-ink-soft">Grounded in live Explore FUNAAB data</span>
          </div>
        )}

        {error && (
          <StatusBanner
            tone="error"
            className="mb-3"
            message={error.message || "Could not reach FUNAAB AI right now. Please try again."}
            action={
              <button
                type="button"
                onClick={clearError}
                className="shrink-0 rounded-full border border-tagred-text/30 bg-surface px-3 py-1 text-xs font-semibold text-tagred-text hover:opacity-90"
              >
                Dismiss
              </button>
            }
          />
        )}

        <div
          ref={logContainerRef}
          role="log"
          aria-label="Conversation with FUNAAB AI"
          aria-live="polite"
          aria-relevant="additions"
          className="relative flex-1 space-y-4 overflow-y-auto scroll-pb-20 rounded-3xl border border-line bg-surface p-4 shadow-[var(--shadow-card)] sm:p-6"
        >
          {messages.length === 0 ? (
            <div className="flex h-full flex-col justify-between gap-6 py-2">
              <div className="mx-auto max-w-xl text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-200">
                  <Sparkles className="h-6 w-6" aria-hidden="true" />
                </span>
                <h2 className="font-display mt-3 text-xl font-semibold text-ink sm:text-2xl">
                  What can I help you find on campus?
                </h2>
                <p className="mt-1.5 text-sm text-ink-soft">
                  Search your department&apos;s timetable, extract answers from course PDFs, check
                  Delightsome & campus vendors, or locate lecture venues.
                </p>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {STARTER_PROMPTS.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => submitPrompt(item.prompt)}
                    className="group flex min-h-11 flex-col items-start rounded-2xl border border-line bg-bg/60 p-3.5 text-left transition hover:border-brand-300 hover:bg-brand-50/50"
                  >
                    <span className="text-xs font-semibold text-brand-700">{item.title}</span>
                    <span className="mt-1 text-xs leading-snug text-ink-soft group-hover:text-ink">
                      {item.prompt}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((message) => {
              const isUser = message.role === "user";
              if (isUser) {
                return (
                  <div key={message.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-brand-600 px-4 py-2.5 text-sm leading-relaxed text-white shadow-sm sm:max-w-[75%]">
                      {extractPlainUserText(message)}
                    </div>
                  </div>
                );
              }

              const parts = Array.isArray(message.parts) ? message.parts : [];
              const textParts = parts.filter((p) => p?.type === "text" && p.text);
              const rawToolParts = parts.filter((p) => p?.type?.startsWith("tool-"));
              const hasPlacesOutput = rawToolParts.some(
                (p) => p.type === "tool-searchCampusPlaces" && p.output?.places?.length
              );
              const toolParts = hasPlacesOutput
                ? rawToolParts.filter((p) => p.type !== "tool-getMyTimetableAndCourses")
                : rawToolParts;

              return (
                <div key={message.id} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-200"
                  >
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-3">
                    {textParts.map((part, idx) => (
                      <FormattedAssistantText key={`${message.id}-txt-${idx}`} text={part.text} />
                    ))}
                    {toolParts.map((part, idx) => (
                      <AssistantToolPart key={`${message.id}-tool-${idx}`} part={part} />
                    ))}
                  </div>
                </div>
              );
            })
          )}

          {isStreaming && (
            <div className="flex items-center gap-2 text-xs text-ink-faint">
              <span className="h-2 w-2 animate-ping rounded-full bg-brand-600" />
              Checking FUNAAB records…
            </div>
          )}

          <div ref={bottomSentinelRef} className="h-1 w-full" />

          {showJumpToBottom && (
            <button
              type="button"
              onClick={() => bottomSentinelRef.current?.scrollIntoView({ behavior: "smooth" })}
              aria-label="Scroll to latest message"
              className="sticky bottom-2 left-1/2 inline-flex min-h-9 -translate-x-1/2 items-center gap-1.5 rounded-full border border-line bg-surface/95 px-3.5 py-1.5 text-xs font-semibold text-ink shadow-md backdrop-blur-sm transition hover:border-brand-300"
            >
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              Jump to latest
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitPrompt(input);
          }}
          className="mt-3 flex items-center gap-2 rounded-2xl border border-line bg-surface p-2 shadow-[var(--shadow-card)] focus-within:border-brand-400 focus-within:ring-4 focus-within:ring-brand-100"
        >
          <label htmlFor="assistant-prompt" className="sr-only">
            Ask FUNAAB AI a question about courses, campus places, events, or marketplace
          </label>
          <input
            ref={inputRef}
            id="assistant-prompt"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your classes, course PDFs, food vendors, or campus map…"
            autoComplete="off"
            className="min-h-10 min-w-0 flex-1 bg-transparent px-3 text-sm text-ink placeholder:text-ink-faint focus:outline-none"
          />
          {isStreaming ? (
            <button
              type="button"
              onClick={stop}
              aria-label="Stop generating"
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-tagred-bg px-3.5 py-2 text-xs font-semibold text-tagred-text transition hover:opacity-90"
            >
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <SendHorizontal className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Ask AI</span>
            </button>
          )}
        </form>
      </div>
    </AppShell>
  );
}
