"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import {
  ArrowDown,
  BookOpen,
  Check,
  Compass,
  GraduationCap,
  History,
  MessageSquarePlus,
  Plus,
  SendHorizontal,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { AssistantToolPart, FormattedAssistantText } from "@/components/assistant/assistant-cards";
import { ComingSoonPage } from "@/components/coming-soon";
import { PageHeader } from "@/components/page-header";
import { StatusBanner } from "@/components/status-banner";
import { getAuthToken } from "@/lib/api";
import {
  createThreadId,
  deleteRemoteThread,
  deriveThreadTitle,
  fetchRemoteThread,
  fetchRemoteThreads,
  formatThreadTime,
  mergeRemoteAndLocalThreads,
  readLocalThreadStore,
  sanitizeMessagesForStorage,
  saveRemoteThread,
  upsertThreadInList,
  writeLocalThreadStore,
} from "@/lib/assistant-storage";
import { useAuth } from "@/lib/auth-context";
import { FEATURES } from "@/lib/features";
import { useReports } from "@/lib/reports-context";

const AI_FEEDBACK_REASONS = [
  "Wrong class / venue",
  "Wrong price or vendor",
  "Missing info / unhelpful",
  "Inaccurate answer",
];

const STARTER_PROMPTS = [
  {
    icon: GraduationCap,
    title: "My Timetable & Next Class",
    prompt: "When is my next class and which hall is it holding in?",
  },
  {
    icon: Compass,
    title: "Hall & Shuttle Directions",
    prompt: "How do I get from Camp Gate to JAO 2, ACAD, or R 205?",
  },
  {
    icon: BookOpen,
    title: "Night Class & Past Questions",
    prompt: "Let's do a night class on CSC 305 — check notes or quiz me.",
  },
  {
    icon: UtensilsCrossed,
    title: "Cheapest Food & Vendors",
    prompt: "Where do I get the cheapest food on campus right now?",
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
  const { fileReport } = useReports();
  const userId = session?.id || session?.authUserId || null;
  const [feedbackByMsg, setFeedbackByMsg] = useState({});
  const [openReportMsgId, setOpenReportMsgId] = useState(null);

  const [input, setInput] = useState("");
  const [showJumpToBottom, setShowJumpToBottom] = useState(false);
  const [threads, setThreads] = useState([]);
  const [activeThreadId, setActiveThreadId] = useState(() => createThreadId());
  const [showHistory, setShowHistory] = useState(false);
  const [loadingThreadId, setLoadingThreadId] = useState(null);

  const bottomSentinelRef = useRef(null);
  const logContainerRef = useRef(null);
  const inputRef = useRef(null);
  const activeThreadIdRef = useRef(activeThreadId);
  const threadsRef = useRef(threads);
  const userIdRef = useRef(userId);
  const hasInteractedRef = useRef(false);
  const hasHydratedRef = useRef(false);

  useEffect(() => {
    activeThreadIdRef.current = activeThreadId;
  }, [activeThreadId]);

  useEffect(() => {
    threadsRef.current = threads;
  }, [threads]);

  useEffect(() => {
    userIdRef.current = userId;
  }, [userId]);

  const persistActiveThread = useCallback((rawMessages, { syncRemote = false } = {}) => {
    const uid = userIdRef.current;
    const tid = activeThreadIdRef.current;
    if (!uid || !tid) return;

    const cleanMessages = sanitizeMessagesForStorage(rawMessages);
    if (!cleanMessages.length) return;

    const existing = threadsRef.current.find((t) => t.id === tid);
    const nextThread = {
      id: tid,
      title: existing?.title && existing.title !== "New chat"
        ? existing.title
        : deriveThreadTitle(cleanMessages),
      updatedAt: new Date().toISOString(),
      messageCount: cleanMessages.length,
      messages: cleanMessages,
    };

    const nextThreads = upsertThreadInList(threadsRef.current, nextThread);
    threadsRef.current = nextThreads;
    setThreads(nextThreads);
    writeLocalThreadStore(uid, { activeThreadId: tid, threads: nextThreads });

    if (syncRemote) {
      saveRemoteThread({ id: tid, title: nextThread.title, messages: cleanMessages }).then((saved) => {
        if (!saved || userIdRef.current !== uid) return;
        const syncedList = upsertThreadInList(threadsRef.current, {
          ...nextThread,
          title: saved.title || nextThread.title,
          updatedAt: saved.updated_at || nextThread.updatedAt,
        });
        threadsRef.current = syncedList;
        setThreads(syncedList);
        writeLocalThreadStore(uid, { activeThreadId: activeThreadIdRef.current, threads: syncedList });
      });
    }
  }, []);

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
    onFinish: ({ messages: finishedMessages }) => {
      persistActiveThread(finishedMessages, { syncRemote: true });
    },
  });

  const isStreaming = status === "submitted" || status === "streaming";

  // Hydrate instant local cache first, then reconcile cross-device Postgres threads.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    hasInteractedRef.current = false;
    hasHydratedRef.current = false;

    (async () => {
      await Promise.resolve();
      if (cancelled) return;

      const localStore = readLocalThreadStore(userId);
      const localTarget =
        (localStore.activeThreadId &&
          localStore.threads.find((t) => t.id === localStore.activeThreadId)) ||
        null;

      if (localStore.threads.length) {
        threadsRef.current = localStore.threads;
        setThreads(localStore.threads);
      }

      if (localStore.activeThreadId) {
        activeThreadIdRef.current = localStore.activeThreadId;
        setActiveThreadId(localStore.activeThreadId);
        if (localTarget?.messages?.length) {
          setMessages(localTarget.messages);
        } else {
          setMessages([]);
        }
      }
      hasHydratedRef.current = true;

      const remoteData = await fetchRemoteThreads();
      if (cancelled || !remoteData) return;

      const currentLocal = readLocalThreadStore(userId);
      const merged = mergeRemoteAndLocalThreads({
        localStore: currentLocal,
        remoteList: remoteData.threads,
        remoteActive: remoteData.active_thread,
      });

      const resolvedActiveId = hasInteractedRef.current
        ? activeThreadIdRef.current
        : currentLocal.activeThreadId || remoteData.active_thread?.id || activeThreadIdRef.current;

      threadsRef.current = merged;
      setThreads(merged);
      writeLocalThreadStore(userId, { activeThreadId: resolvedActiveId, threads: merged });

      if (!hasInteractedRef.current) {
        const chosen = merged.find((t) => t.id === resolvedActiveId);
        if (chosen?.messages?.length) {
          activeThreadIdRef.current = chosen.id;
          setActiveThreadId(chosen.id);
          setMessages(chosen.messages);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, setMessages]);

  // Cache in-flight user messages to localStorage immediately so rapid refreshes keep them.
  useEffect(() => {
    if (!userId || !hasHydratedRef.current || !messages.length) return;
    const cleanMessages = sanitizeMessagesForStorage(messages);
    if (!cleanMessages.length) return;

    const tid = activeThreadIdRef.current;
    const existing = threadsRef.current.find((t) => t.id === tid);
    const updatedThread = {
      id: tid,
      title: existing?.title && existing.title !== "New chat"
        ? existing.title
        : deriveThreadTitle(cleanMessages),
      updatedAt: new Date().toISOString(),
      messageCount: cleanMessages.length,
      messages: cleanMessages,
    };
    const nextThreads = upsertThreadInList(threadsRef.current, updatedThread);
    threadsRef.current = nextThreads;
    writeLocalThreadStore(userId, { activeThreadId: tid, threads: nextThreads });
  }, [userId, messages]);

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
    hasInteractedRef.current = true;
    if (showHistory) setShowHistory(false);
    if (error) clearError();
    sendMessage({ text: clean });
    setInput("");
    inputRef.current?.focus();
  }

  function handleNewChat() {
    if (isStreaming) {
      stop();
      if (messages.length) persistActiveThread(messages, { syncRemote: true });
    }
    if (error) clearError();
    hasInteractedRef.current = true;

    const nextId = createThreadId();
    activeThreadIdRef.current = nextId;
    setActiveThreadId(nextId);
    setMessages([]);
    setInput("");
    setOpenReportMsgId(null);
    setShowHistory(false);

    if (userId) {
      writeLocalThreadStore(userId, { activeThreadId: nextId, threads: threadsRef.current });
    }
    inputRef.current?.focus();
  }

  async function handleSelectThread(thread) {
    if (!thread || thread.id === activeThreadIdRef.current) {
      setShowHistory(false);
      return;
    }
    if (isStreaming) stop();
    if (error) clearError();
    hasInteractedRef.current = true;

    activeThreadIdRef.current = thread.id;
    setActiveThreadId(thread.id);
    setShowHistory(false);

    if (Array.isArray(thread.messages) && thread.messages.length) {
      setMessages(thread.messages);
    } else {
      setMessages([]);
    }

    if (userId) {
      writeLocalThreadStore(userId, { activeThreadId: thread.id, threads: threadsRef.current });
    }

    setLoadingThreadId(thread.id);
    const remote = await fetchRemoteThread(thread.id);
    setLoadingThreadId(null);
    if (remote && activeThreadIdRef.current === thread.id) {
      const cleanMsgs = sanitizeMessagesForStorage(remote.messages);
      if (cleanMsgs.length) {
        setMessages(cleanMsgs);
      }
      const nextThread = {
        id: remote.id,
        title: remote.title || thread.title,
        updatedAt: remote.updated_at || thread.updatedAt,
        messageCount: cleanMsgs.length,
        messages: cleanMsgs,
      };
      const updatedList = upsertThreadInList(threadsRef.current, nextThread);
      threadsRef.current = updatedList;
      setThreads(updatedList);
      if (userId) {
        writeLocalThreadStore(userId, { activeThreadId: thread.id, threads: updatedList });
      }
    }
  }

  function handleDeleteThread(e, threadId) {
    e.stopPropagation();
    const filtered = threadsRef.current.filter((t) => t.id !== threadId);
    threadsRef.current = filtered;
    setThreads(filtered);

    if (activeThreadIdRef.current === threadId) {
      const nextId = createThreadId();
      activeThreadIdRef.current = nextId;
      setActiveThreadId(nextId);
      setMessages([]);
    }

    if (userId) {
      writeLocalThreadStore(userId, {
        activeThreadId: activeThreadIdRef.current,
        threads: filtered,
      });
    }
    deleteRemoteThread(threadId);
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
          <div className="flex items-center gap-2">
            {threads.length > 0 && (
              <button
                type="button"
                onClick={() => setShowHistory((prev) => !prev)}
                aria-expanded={showHistory}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
              >
                <History className="h-3.5 w-3.5" aria-hidden="true" />
                History ({threads.length})
              </button>
            )}
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleNewChat}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-700"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                New chat
              </button>
            )}
          </div>
        }
      />

      <div className="mx-auto flex h-[calc(100dvh-13.5rem)] min-h-[28rem] max-w-4xl flex-col px-4 py-4 lg:h-[calc(100dvh-10rem)] lg:px-6">
        {scopeBadge && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brand-200 bg-brand-50/70 px-3.5 py-2 text-xs text-brand-700">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Personalizing answers for <strong>{scopeBadge}</strong>
            </span>
            <span className="text-[11px] text-ink-soft">
              {loadingThreadId ? "Syncing thread..." : "Synced across your devices"}
            </span>
          </div>
        )}

        {showHistory && threads.length > 0 && (
          <div
            role="region"
            aria-label="Saved chats"
            className="mb-3 rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow-card)]"
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-ink">Saved conversations</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleNewChat}
                  className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-100"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  New chat
                </button>
                <button
                  type="button"
                  onClick={() => setShowHistory(false)}
                  aria-label="Close chat history"
                  className="rounded-lg p-1 text-ink-faint transition hover:bg-bg hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
              {threads.map((t) => {
                const isActive = t.id === activeThreadId;
                return (
                  <div
                    key={t.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs transition ${
                      isActive
                        ? "border-brand-300 bg-brand-50/70 text-brand-700"
                        : "border-line bg-bg/60 text-ink hover:border-brand-200"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectThread(t)}
                      className="min-w-0 flex-1 py-0.5 text-left"
                    >
                      <p className="truncate font-semibold">{t.title || "New chat"}</p>
                      <p className="mt-0.5 text-[11px] text-ink-faint">
                        {formatThreadTime(t.updatedAt)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteThread(e, t.id)}
                      aria-label={`Delete ${t.title || "chat"}`}
                      className="shrink-0 rounded-lg p-1.5 text-ink-faint transition hover:bg-tagred-bg hover:text-tagred-text"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {error && (
          <StatusBanner
            tone="error"
            className="mb-3"
            message={(() => {
              const raw = String(error.message || "").trim();
              if (raw.startsWith("{")) {
                try {
                  const parsed = JSON.parse(raw);
                  if (parsed?.error) return parsed.error;
                } catch {
                  // Use raw message below.
                }
              }
              return raw || "Could not reach FUNAAB AI right now. Please try again.";
            })()}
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
            <div className="flex h-full flex-col justify-center gap-6 py-3">
              <div className="mx-auto max-w-xl text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-200">
                  <Sparkles className="h-6 w-6" aria-hidden="true" />
                </span>
                <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-brand-700">
                  FUNAAB Campus Assistant
                </p>
                <h2 className="font-display mt-1 text-xl font-semibold text-ink sm:text-2xl">
                  {session?.fullName
                    ? `Hey ${session.fullName.split(" ")[0]}, what are we tackling today?`
                    : "What can I help you find on campus?"}
                </h2>
                <p className="mt-1.5 text-sm text-ink-soft">
                  Ask about your department timetable, lecture hall shuttle directions, course PDFs
                  &amp; night-class quizzes, or campus vendors.
                </p>
              </div>

              <div className="mx-auto grid w-full max-w-2xl gap-2.5 sm:grid-cols-2">
                {STARTER_PROMPTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => submitPrompt(item.prompt)}
                      className="group flex min-h-11 items-start gap-3 rounded-2xl border border-line bg-bg/60 p-3.5 text-left transition hover:border-brand-300 hover:bg-brand-50/50"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-200/70">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <span className="block text-xs font-semibold text-ink group-hover:text-brand-700">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block text-xs leading-snug text-ink-soft">
                          {item.prompt}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {threads.length > 0 && (
                <div className="mx-auto w-full max-w-2xl border-t border-line/70 pt-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                    Continue a recent chat
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {threads.slice(0, 3).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleSelectThread(t)}
                        className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-bg/70 px-3 py-1.5 text-xs font-medium text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
                      >
                        <History className="h-3 w-3 shrink-0 text-ink-faint" aria-hidden="true" />
                        <span className="truncate max-w-[14rem]">{t.title || "Saved chat"}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            messages.map((message, msgIndex) => {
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
              const isLastMessage = msgIndex === messages.length - 1;
              const canRate = !(isStreaming && isLastMessage) && (textParts.length > 0 || toolParts.length > 0);
              const prevUserMsg = messages
                .slice(0, msgIndex)
                .reverse()
                .find((m) => m.role === "user");
              const userPromptText = extractPlainUserText(prevUserMsg);
              const replyText = textParts.map((p) => p.text).join(" ").trim();
              const rated = feedbackByMsg[message.id];

              const submitFeedback = async (rating, reason = "") => {
                setFeedbackByMsg((prev) => ({ ...prev, [message.id]: rating }));
                setOpenReportMsgId(null);
                const token = await getAuthToken();
                fetch("/api/assistant/feedback", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                  },
                  body: JSON.stringify({
                    messageId: message.id,
                    rating,
                    reason,
                    prompt: userPromptText,
                    reply: replyText,
                  }),
                }).catch(() => {});
                if (rating === "down") {
                  const targetPrompt = (userPromptText || "Answer").slice(0, 70);
                  const detail = `${reason || "Inaccurate answer"} | Reply: ${(replyText || "[card only]").slice(0, 140)}`;
                  fileReport({ target: `FUNAAB AI: ${targetPrompt}`, reason: detail }).catch(() => {});
                }
              };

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
                    {canRate && (
                      <div className="pt-0.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-faint">
                          {rated === "up" ? (
                            <span className="inline-flex items-center gap-1 font-medium text-brand-700">
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Marked helpful
                            </span>
                          ) : rated === "down" ? (
                            <span className="inline-flex items-center gap-1 font-medium text-ink-soft">
                              <Check className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
                              Flagged — thanks for helping improve FUNAAB AI
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => submitFeedback("up")}
                                aria-label="Mark answer helpful"
                                className="inline-flex min-h-7 items-center gap-1 rounded-full border border-line bg-bg/60 px-2.5 py-0.5 transition hover:border-brand-300 hover:text-brand-700"
                              >
                                <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                                Helpful
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenReportMsgId((cur) => (cur === message.id ? null : message.id))
                                }
                                aria-label="Report wrong answer"
                                aria-expanded={openReportMsgId === message.id}
                                className="inline-flex min-h-7 items-center gap-1 rounded-full border border-line bg-bg/60 px-2.5 py-0.5 transition hover:border-red-300 hover:text-red-600"
                              >
                                <ThumbsDown className="h-3 w-3" aria-hidden="true" />
                                Wrong answer?
                              </button>
                            </>
                          )}
                        </div>
                        {openReportMsgId === message.id && !rated && (
                          <div className="mt-2 flex flex-wrap gap-1.5 rounded-2xl border border-line bg-bg/70 p-2.5">
                            <span className="w-full text-[11px] font-medium text-ink-soft">
                              What was wrong with this answer?
                            </span>
                            {AI_FEEDBACK_REASONS.map((reason) => (
                              <button
                                key={reason}
                                type="button"
                                onClick={() => submitFeedback("down", reason)}
                                className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                              >
                                {reason}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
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
