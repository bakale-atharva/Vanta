"use client";

import type { EveMessagePart } from "eve/react";

function formatJsonPreview(value: unknown): string {
  if (value === undefined) return "";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export function ToolCallCard({
  part,
}: {
  readonly part: Extract<EveMessagePart, { type: "tool" }>;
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
      : part.state === "failed" ||
          part.state === "rejected" ||
          part.state === "cancelled"
        ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
        : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300";

  const isWorking =
    part.state === "streaming" ||
    part.state === "requested" ||
    part.state === "running";

  return (
    <details
      open={isWorking || part.error !== undefined}
      className="my-2 rounded-lg border border-zinc-200 bg-zinc-50/80 px-3 py-2 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-300"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-mono">
        <span className="truncate">
          <span className="text-zinc-400 dark:text-zinc-500">tool/</span>
          <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
            {part.name}
          </strong>
          {part.label && part.label !== part.name ? (
            <span className="ml-1.5 font-sans text-zinc-500 dark:text-zinc-400">
              — {part.label}
            </span>
          ) : null}
        </span>
        <span
          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${stateBadgeClass}`}
        >
          {part.state}
        </span>
      </summary>
      {inputText ? (
        <div className="mt-2">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Input
          </div>
          <pre className="max-h-40 overflow-auto rounded border border-zinc-200/70 bg-white p-2 font-mono text-[11px] dark:border-zinc-800 dark:bg-zinc-950">
            {inputText}
          </pre>
        </div>
      ) : null}
      {outputText ? (
        <div className="mt-2">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            {part.error !== undefined ? "Error" : "Output"}
          </div>
          <pre className="max-h-48 overflow-auto rounded border border-zinc-200/70 bg-white p-2 font-mono text-[11px] dark:border-zinc-800 dark:bg-zinc-950">
            {outputText}
          </pre>
        </div>
      ) : null}
    </details>
  );
}
