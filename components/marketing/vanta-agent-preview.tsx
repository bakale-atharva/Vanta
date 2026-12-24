"use client";

import { Badge } from "@/components/ui/badge";
import { Check, FileText, Search, Sparkles } from "lucide-react";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

const PROMPT =
  "Summarize Aurora Station's power budget, telemetry interval, and commander.";

const RECORDS = [
  {
    code: "File 0004",
    title: "Aurora Station — Power Budget",
    category: "Science",
    detail: "42 kW solar arrays · 180 kWh sodium-ion",
    relevance: 98,
  },
  {
    code: "File 0005",
    title: "Aurora Station — Telemetry Stack",
    category: "Technology",
    detail: "Rust sensors · 15s compressed packets",
    relevance: 94,
  },
  {
    code: "File 0006",
    title: "Aurora Station — Founding Log",
    category: "History",
    detail: "Oct 2024 · Commander Elena Vance",
    relevance: 91,
  },
] as const;

const BEATS = {
  typing: 0,
  searching: 2100,
  records: 3300,
  answer: 6100,
  end: 11200,
} as const;

type Beat = keyof typeof BEATS;

function useScript(): { beat: Beat; loop: number } {
  const [state, setState] = useState<{ beat: Beat; loop: number }>({
    beat: "typing",
    loop: 0,
  });

  useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = [];
    const schedule = () => {
      timers.forEach(clearTimeout);
      timers = (Object.keys(BEATS) as Beat[])
        .filter((name) => name !== "typing")
        .map((name) =>
          setTimeout(() => {
            if (name === "end") {
              setState((s) => ({ beat: "typing", loop: s.loop + 1 }));
              schedule();
            } else {
              setState((s) => ({ ...s, beat: name }));
            }
          }, BEATS[name]),
        );
    };
    schedule();
    return () => timers.forEach(clearTimeout);
  }, []);

  return state;
}

function TypedText({ text }: { readonly text: string }) {
  const reduced = useReducedMotion();
  const [count, setCount] = useState(reduced ? text.length : 0);

  useEffect(() => {
    if (reduced) return;
    const controls = animate(0, text.length, {
      duration: 1.55,
      ease: "linear",
      onUpdate: (v) => setCount(Math.round(v)),
    });
    return () => controls.stop();
  }, [text, reduced]);

  return (
    <>
      {text.slice(0, count)}
      {count < text.length ? (
        <span className="ml-0.5 inline-block h-4 w-px translate-y-0.5 animate-pulse bg-current" />
      ) : null}
    </>
  );
}

function MatchMeter({
  value,
  delay,
}: {
  readonly value: number;
  readonly delay: number;
}) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? value : 0);

  useEffect(() => {
    if (reduced) return;
    const controls = animate(0, value, {
      duration: 0.9,
      delay,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [value, delay, reduced]);

  const r = 15;
  return (
    <div className="relative grid size-10 shrink-0 place-items-center">
      <svg viewBox="0 0 38 38" className="absolute inset-0 -rotate-90">
        <circle
          cx="19"
          cy="19"
          r={r}
          stroke="var(--muted)"
          strokeWidth="3.5"
          fill="none"
        />
        <motion.circle
          cx="19"
          cy="19"
          r={r}
          stroke="var(--success)"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
          initial={{ pathLength: reduced ? value / 100 : 0 }}
          animate={{ pathLength: value / 100 }}
          transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <span className="text-[10px] font-semibold tabular-nums">{shown}%</span>
    </div>
  );
}

export function VantaAgentPreview() {
  const { beat, loop } = useScript();
  const after = (b: Beat) => BEATS[beat] >= BEATS[b];

  return (
    <div className="relative">
      <div
        aria-hidden
        className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-primary/20 via-transparent to-primary/10 blur-2xl"
      />

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_30px_80px_-30px_rgba(180,130,20,0.22)]">
        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold tracking-tight">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            Vanta agent
          </div>
          <Badge variant="accent">Pro</Badge>
        </div>

        <div className="flex min-h-[25.5rem] flex-col gap-3 p-5 text-sm">
          <div className="ml-auto max-w-[88%] rounded-2xl bg-primary px-4 py-2.5 leading-6 text-primary-foreground">
            <TypedText key={loop} text={PROMPT} />
          </div>

          <AnimatePresence>
            {after("searching") ? (
              <motion.div
                key="tool-call"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex w-fit items-center gap-2 rounded-full border border-border px-3 py-1 font-mono text-[11px] text-muted-foreground"
              >
                {after("records") ? (
                  <Check className="size-3.5 text-success" />
                ) : (
                  <Search className="size-3.5 animate-pulse text-primary" />
                )}
                {after("records")
                  ? "search_files → 3 of 750 records"
                  : 'search_files("Aurora Station")…'}
              </motion.div>
            ) : null}
          </AnimatePresence>

          <div className="flex flex-col gap-2">
            <AnimatePresence>
              {after("records")
                ? RECORDS.map((record, i) => (
                    <motion.div
                      key={record.code}
                      initial={{ opacity: 0, x: -14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{
                        delay: i * 0.22,
                        duration: 0.4,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-sm"
                    >
                      <MatchMeter
                        value={record.relevance}
                        delay={0.18 + i * 0.22}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold leading-5">
                          {record.code}: {record.title}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {record.detail}
                        </p>
                      </div>
                      <Badge variant="secondary" shape="chip">
                        {record.category}
                      </Badge>
                    </motion.div>
                  ))
                : null}
            </AnimatePresence>
          </div>

          <AnimatePresence>
            {after("answer") ? (
              <motion.div
                key="synthesized-reply"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                className="mr-auto max-w-[94%] rounded-2xl bg-muted p-3.5"
              >
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-primary">
                  <Sparkles className="size-3.5" /> Cited synthesis
                </p>
                <p className="flex gap-2 text-xs leading-5 text-foreground">
                  <FileText className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                  <span>
                    Draws <strong>42 kW</strong> solar with{" "}
                    <strong>180 kWh</strong> sodium-ion storage, transmits every{" "}
                    <strong>15s</strong> via Rust telemetry, and is led by{" "}
                    <strong>Commander Elena Vance</strong>.
                  </span>
                </p>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
