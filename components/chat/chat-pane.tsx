"use client";

import { classifyChatError } from "@/lib/chat-errors";
import { useAuth } from "@clerk/nextjs";
import { activeTurn, openInteractions } from "eve/events";
import { signInEnding, useEveAgent, type EveMessagePart } from "eve/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { VantaLogo } from "../vanta-logo";
import { ToolCallCard } from "./tool-call-card";

const SAMPLE_PROMPTS = [
  "Search the Vanta files for Aurora Station and summarize its power budget, telemetry interval, and commander, citing exact file titles.",
  "List up to 5 files in the Science category.",
  "Find the file about Mount Everest and read its full contents, citing the file title.",
  "Search the Vanta files for Quantum Flamingo Protocol and tell me what it says.",
] as const;

type ChatPaneProps = {
  readonly resumeSessionId?: string;
  readonly chatTitle?: string;
  readonly onOpenSidebar: () => void;
  readonly onNewChat: () => void;
  readonly onSessionCreated: (
    sessionId: string,
    firstMessage: string,
  ) => Promise<void> | void;
  readonly onSessionTurn: (sessionId: string) => Promise<void> | void;
};

function SignInInteraction({
  part,
}: {
  readonly part: Extract<EveMessagePart, { type: "interaction" }>;
}) {
  if (part.request.kind !== "sign-in") return null;
  const signIn = part.request.signIn;
  const name = signIn?.displayName ?? signIn?.name ?? "Account";

  if (part.status === "settled" && part.outcome !== undefined) {
    return (
      <p className="my-1 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
        {`${name}: ${signInEnding(part.outcome)}.`}
      </p>
    );
  }

  return (
    <div className="my-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-zinc-700 dark:text-zinc-200">
        {signIn?.instructions ?? part.request.prompt}
      </p>
      {signIn?.userCode ? (
        <code className="mt-1.5 inline-block rounded bg-zinc-200 px-1.5 py-0.5 font-mono text-[11px] dark:bg-zinc-800">
          {signIn.userCode}
        </code>
      ) : null}
      {signIn?.url ? (
        <div className="mt-2">
          <a
            href={signIn.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex rounded-full bg-foreground px-3 py-1 font-medium text-background"
          >
            Sign in
          </a>
        </div>
      ) : null}
    </div>
  );
}

export function ChatPane({
  resumeSessionId,
  chatTitle,
  onOpenSidebar,
  onNewChat,
  onSessionCreated,
  onSessionTurn,
}: ChatPaneProps) {
  const { getToken } = useAuth();
  const getTokenRef = useRef(getToken);
  const onSessionCreatedRef = useRef(onSessionCreated);
  const onSessionTurnRef = useRef(onSessionTurn);
  const persistedSessionRef = useRef<string | null>(resumeSessionId ?? null);
  const pendingFirstMessageRef = useRef<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const [input, setInput] = useState("");
  const [sendError, setSendError] = useState<unknown>(null);
  const [freeTextAnswers, setFreeTextAnswers] = useState<Record<string, string>>(
    {},
  );

  useEffect(() => {
    getTokenRef.current = getToken;
  }, [getToken]);

  useEffect(() => {
    onSessionCreatedRef.current = onSessionCreated;
  }, [onSessionCreated]);

  useEffect(() => {
    onSessionTurnRef.current = onSessionTurn;
  }, [onSessionTurn]);

  const agent = useEveAgent({
    ...(resumeSessionId
      ? {
          initialSession: { sessionId: resumeSessionId, streamIndex: 0 },
          resume: true,
        }
      : {}),
    auth: {
      bearer: async () => {
        const token = await getTokenRef.current();
        if (!token) {
          throw new Error("Session unavailable. Please sign in again.");
        }
        return token;
      },
    },
    onSessionChange: (nextSession) => {
      if (!nextSession) return;
      if (!persistedSessionRef.current && pendingFirstMessageRef.current) {
        persistedSessionRef.current = nextSession.sessionId;
        const firstMessage = pendingFirstMessageRef.current;
        pendingFirstMessageRef.current = null;
        void onSessionCreatedRef.current(nextSession.sessionId, firstMessage);
      }
    },
    onFinish: () => {
      const currentSessionId = persistedSessionRef.current;
      if (currentSessionId) {
        void onSessionTurnRef.current(currentSessionId);
      }
    },
  });

  const isResuming = agent.status === "resuming";
  const isTurnActive =
    agent.status === "busy" || activeTurn(agent.view) !== undefined;

  const activeError = sendError ?? agent.error;
  const classifiedError = activeError ? classifyChatError(activeError) : null;
  const isSessionExpired = classifiedError?.kind === "session_expired";

  const pendingInteractions = openInteractions(agent.view).filter(
    (item) => item.request.kind !== "sign-in" && item.answer === undefined,
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [agent.messages.length, agent.status]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  function submitMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || isResuming || isSessionExpired) return;
    setSendError(null);
    setInput("");

    if (!persistedSessionRef.current) {
      pendingFirstMessageRef.current = text;
    }

    void agent.send(text).catch((err) => {
      if (!persistedSessionRef.current) {
        pendingFirstMessageRef.current = null;
      }
      setSendError(err);
    });
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-white dark:bg-black">
      <div className="flex items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3 sm:px-6 dark:border-zinc-800">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Open conversations"
            className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 md:hidden dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
          >
            Chats
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-zinc-950 sm:text-base dark:text-zinc-50">
              {chatTitle ?? "New conversation"}
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {isResuming
                ? "Restoring conversation…"
                : isTurnActive
                  ? "Vanta is working…"
                  : "Ready · 750+ indexed records"}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
              isTurnActive
                ? "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300"
                : isResuming
                  ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
                  : "border-zinc-200 text-zinc-600 dark:border-zinc-800 dark:text-zinc-400"
            }`}
          >
            {agent.status}
          </span>
          <button
            type="button"
            onClick={onNewChat}
            disabled={isResuming}
            className="rounded-full border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
          >
            New chat
          </button>
        </div>
      </div>

      {classifiedError ? (
        <div
          role="alert"
          className="mx-auto mt-3 w-full max-w-3xl px-4 sm:px-6"
        >
          <div className="flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-100">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{classifiedError.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-red-800 dark:text-red-200">
                  {classifiedError.message}
                </p>
                {classifiedError.hint ? (
                  <p className="mt-1 text-xs text-red-700 dark:text-red-300">
                    {classifiedError.hint}
                  </p>
                ) : null}
                {classifiedError.supportId ? (
                  <p className="mt-1 font-mono text-[11px] text-red-700/80 dark:text-red-300/80">
                    Reference: {classifiedError.supportId}
                  </p>
                ) : null}
              </div>
              {classifiedError.actionType === "link" &&
              classifiedError.actionHref ? (
                <Link
                  href={classifiedError.actionHref}
                  className="shrink-0 rounded-full bg-red-900 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-800 dark:bg-red-100 dark:text-red-950 dark:hover:bg-red-200"
                >
                  {classifiedError.actionLabel}
                </Link>
              ) : classifiedError.actionType === "new_chat" ? (
                <button
                  type="button"
                  onClick={onNewChat}
                  className="shrink-0 rounded-full bg-red-900 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-800 dark:bg-red-100 dark:text-red-950 dark:hover:bg-red-200"
                >
                  {classifiedError.actionLabel}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          {agent.messages.length === 0 ? (
            isResuming ? (
              <div className="my-12 flex flex-col items-center justify-center gap-2 text-center">
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Loading conversation history…
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Replaying messages from Eve.
                </p>
              </div>
            ) : (
              <div className="my-6 flex flex-col gap-5 rounded-2xl border border-zinc-200 bg-zinc-50/60 p-6 dark:border-zinc-800 dark:bg-zinc-950">
                <div className="flex items-center gap-3">
                  <VantaLogo size="sm" showWordmark={false} />
                  <div>
                    <h2 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                      Ask Vanta anything
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      General chat or live search across 750+ stored records.
                    </p>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {SAMPLE_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isResuming || isSessionExpired}
                      onClick={() => submitMessage(prompt)}
                      className="rounded-xl border border-zinc-200 bg-white p-3 text-left text-xs leading-relaxed text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )
          ) : (
            agent.messages.map((message) => {
              const isUser = message.role === "user";
              return (
                <article
                  key={message.id}
                  className={`flex flex-col gap-1.5 rounded-2xl px-4 py-3 text-sm ${
                    isUser
                      ? "ml-auto max-w-[85%] bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950"
                      : "mr-auto w-full max-w-[94%] border border-zinc-200 bg-white text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                  }`}
                >
                  <header className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
                    {isUser ? "You" : "Vanta"}
                  </header>
                  {message.parts.map((part, index) => {
                    if (part.type === "text") {
                      return (
                        <p
                          key={part.id ?? index}
                          className="whitespace-pre-wrap leading-relaxed"
                        >
                          {part.text}
                        </p>
                      );
                    }
                    if (part.type === "reasoning") {
                      return (
                        <details
                          key={part.id ?? index}
                          className="my-1 rounded-lg border border-zinc-200/80 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
                        >
                          <summary className="cursor-pointer font-medium">
                            Reasoning
                          </summary>
                          <p className="mt-1.5 whitespace-pre-wrap leading-relaxed">
                            {part.text}
                          </p>
                        </details>
                      );
                    }
                    if (part.type === "tool") {
                      return (
                        <ToolCallCard key={part.callId || index} part={part} />
                      );
                    }
                    if (part.type === "interaction") {
                      return (
                        <SignInInteraction
                          key={part.interactionId || index}
                          part={part}
                        />
                      );
                    }
                    return null;
                  })}
                </article>
              );
            })
          )}

          {pendingInteractions.map(({ interactionId, request }) => (
            <fieldset
              key={interactionId}
              disabled={isResuming}
              className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                {request.kind === "approval"
                  ? "Approval required"
                  : "Input requested"}
              </legend>
              <p className="mb-3 text-sm text-zinc-800 dark:text-zinc-200">
                {request.prompt}
              </p>
              {request.options && request.options.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {request.options.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() =>
                        void agent
                          .respond([{ interactionId, optionId: option.id }])
                          .catch((err) => setSendError(err))
                      }
                      className="rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-900 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-800"
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              ) : (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    const text = (freeTextAnswers[interactionId] ?? "").trim();
                    if (!text) return;
                    void agent
                      .respond([{ interactionId, text }])
                      .catch((err) => setSendError(err));
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={freeTextAnswers[interactionId] ?? ""}
                    onChange={(event) =>
                      setFreeTextAnswers((prev) => ({
                        ...prev,
                        [interactionId]: event.target.value,
                      }))
                    }
                    placeholder="Type your response…"
                    className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-background"
                  >
                    Submit
                  </button>
                </form>
              )}
            </fieldset>
          ))}

          <div ref={bottomRef} />
        </div>
      </div>

      <div className="border-t border-zinc-200 px-4 py-3 sm:px-6 dark:border-zinc-800">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submitMessage(input);
          }}
          className="mx-auto flex w-full max-w-3xl items-end gap-2"
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                submitMessage(input);
              }
            }}
            placeholder={
              isSessionExpired
                ? "Session expired — start a new chat"
                : "Ask Vanta or search files… (Enter to send, Shift+Enter for newline)"
            }
            disabled={isResuming || isSessionExpired}
            aria-label="Message"
            className="max-h-40 min-h-[42px] min-w-0 flex-1 resize-none rounded-2xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
          {isTurnActive ? (
            <button
              type="button"
              onClick={() => void agent.cancel()}
              className="shrink-0 rounded-full border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Stop
            </button>
          ) : null}
          <button
            type="submit"
            disabled={
              isResuming || isSessionExpired || input.trim().length === 0
            }
            className="shrink-0 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-colors hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 disabled:opacity-40"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
