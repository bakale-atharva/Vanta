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
      ? "bg-success-soft text-success"
      : part.state === "failed" ||
          part.state === "rejected" ||
          part.state === "cancelled"
        ? "bg-destructive-soft text-destructive"
        : "bg-accent text-accent-foreground";

  const isWorking =
    part.state === "streaming" ||
    part.state === "requested" ||
    part.state === "running";

  return (
    <details
      open={isWorking || part.error !== undefined}
      className="my-2 rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-mono">
        <span className="truncate">
          <span className="opacity-60">tool/</span>
          <strong className="font-semibold text-foreground">{part.name}</strong>
          {part.label && part.label !== part.name ? (
            <span className="ml-1.5 font-sans text-muted-foreground">
              — {part.label}
            </span>
          ) : null}
        </span>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${stateBadgeClass}`}
        >
          {part.state}
        </span>
      </summary>
      {inputText ? (
        <div className="mt-2">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Input
          </div>
          <pre className="max-h-40 overflow-auto rounded-lg border border-border bg-card p-2 font-mono text-[11px] text-foreground">
            {inputText}
          </pre>
        </div>
      ) : null}
      {outputText ? (
        <div className="mt-2">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {part.error !== undefined ? "Error" : "Output"}
          </div>
          <pre className="max-h-48 overflow-auto rounded-lg border border-border bg-card p-2 font-mono text-[11px] text-foreground">
            {outputText}
          </pre>
        </div>
      ) : null}
    </details>
  );
}
