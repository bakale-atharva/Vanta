"use client";

import { useAuth } from "@clerk/nextjs";
import { activeTurn } from "eve/events";
import { useEveAgent, type EveMessagePart } from "eve/react";
import { useEffect, useRef, useState } from "react";

const SAMPLE_PROMPTS = [
  "Search the Vanta files for Aurora Station and summarize its power budget, telemetry interval, and commander, citing exact file titles.",
  "List up to 5 files in the Science category.",
  "Find the file about Mount Everest and read its full contents, citing the file title.",
  "Search the Vanta files for Quantum Flamingo Protocol and tell me what it says.",
] as const;

function formatJsonPreview(value: unknown): string {
  if (value === undefined) return "";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function ToolCallBadge({
  part,
}: {
  part: Extract<EveMessagePart, { type: "tool" }>;
}) {
  const inputText =
    part.input !== undefined ? formatJsonPreview(part.input) : part.inputText;
  const outputText =
    part.error !== undefined
      ? formatJsonPreview(part.error)
      : part.output !== undefined
        ? formatJsonPreview(part.output)
        : "";

  const stateBadgeClass =
    part.state === "completed"
      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
      : part.state === "failed" || part.state === "rejected"
        ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
        : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300";

  return (
    <details
      open
      className="my-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
    >
      <summary className="flex cursor-pointer items-center justify-between gap-2 font-mono">
        <span>
          Tool: <strong>{part.name}</strong>
          {part.label && part.label !== part.name ? (
            <span className="ml-1.5 text-zinc-500">({part.label})</span>
          ) : null}
        </span>
        <span
          className={`rounded px-1.5 py-0.5 text-[11px] uppercase tracking-wide ${stateBadgeClass}`}
        >
          {part.state}
        </span>
      </summary>
      {inputText ? (
        <div className="mt-2">
          <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-zinc-500">
            Input
          </div>
          <pre className="max-h-40 overflow-auto rounded bg-white p-2 font-mono text-[11px] dark:bg-black">
            {inputText}
          </pre>
        </div>
      ) : null}
      {outputText ? (
        <div className="mt-2">
          <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-zinc-500">
            {part.error !== undefined ? "Error" : "Output"}
          </div>
          <pre className="max-h-48 overflow-auto rounded bg-white p-2 font-mono text-[11px] dark:bg-black">
            {outputText}
          </pre>
        </div>
      ) : null}
    </details>
  );
}

export function QuickChat() {
  const { getToken } = useAuth();
  const getTokenRef = useRef(getToken);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getTokenRef.current = getToken;
  }, [getToken]);

  const agent = useEveAgent({
    auth: {
      bearer: async () => {
        const token = await getTokenRef.current();
        if (!token) {
          throw new Error("Session unavailable. Please sign in again.");
        }
        return token;
      },
    },
  });

  const isResuming = agent.status === "resuming";
  const isTurnActive =
    agent.status === "busy" || activeTurn(agent.view) !== undefined;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [agent.messages.length, agent.status]);

  function submitMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || isResuming) return;
    setInput("");
    void agent.send(text);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3 dark:border-zinc-800">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            Vanta Test Chat
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Temporary Phase 3 test interface (full chat &amp; history arrive in
            Phase 4).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-zinc-200 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:border-zinc-700 dark:text-zinc-300">
            {agent.status}
          </span>
          <button
            type="button"
            onClick={() => agent.newSession()}
            disabled={isResuming}
            className="rounded-full border border-zinc-200 px-3 py-1 text-xs font-medium transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            New chat
          </button>
        </div>
      </div>

      {agent.error ? (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          {agent.error.message}
        </div>
      ) : null}

      <div className="flex flex-1 flex-col gap-4 overflow-y-auto pb-4">
        {agent.messages.length === 0 ? (
          <div className="my-auto flex flex-col gap-3 rounded-xl border border-dashed border-zinc-200 p-5 dark:border-zinc-800">
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
              Try a prompt to exercise the Convex file tools:
            </p>
            <div className="flex flex-col gap-2">
              {SAMPLE_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isResuming}
                  onClick={() => submitMessage(prompt)}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-left text-xs text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          agent.messages.map((message) => {
            const isUser = message.role === "user";
            return (
              <article
                key={message.id}
                className={`flex flex-col gap-1 rounded-xl px-4 py-3 text-sm ${
                  isUser
                    ? "ml-auto max-w-[85%] bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-900"
                    : "mr-auto w-full max-w-[92%] border border-zinc-200 bg-white text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                }`}
              >
                <header className="text-[11px] font-medium uppercase tracking-wide opacity-60">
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
                  if (part.type === "tool") {
                    return (
                      <ToolCallBadge key={part.callId || index} part={part} />
                    );
                  }
                  return null;
                })}
              </article>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submitMessage(input);
        }}
        className="mt-2 flex items-center gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-800"
      >
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask Vanta or search files…"
          disabled={isResuming}
          aria-label="Message"
          className="min-w-0 flex-1 rounded-full border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
        {isTurnActive ? (
          <button
            type="button"
            onClick={() => void agent.cancel()}
            className="rounded-full border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Stop
          </button>
        ) : null}
        <button
          type="submit"
          disabled={isResuming || input.trim().length === 0}
          className="rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-colors hover:opacity-90 disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </div>
  );
}
