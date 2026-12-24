"use client";

import { VantaLogo } from "@/components/vanta-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@clerk/nextjs";
import {
  ArrowRight,
  Check,
  Database,
  History,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import Link from "next/link";
import { useRef, useState } from "react";
import { useIsHydrated } from "./use-is-hydrated";
import { VantaAgentPreview } from "./vanta-agent-preview";

const EASE = [0.22, 1, 0.36, 1] as const;

const REVEAL = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.6, ease: EASE },
} as const;

const ARCHIVE_CATEGORIES = [
  {
    name: "Science",
    count: "108 records",
    sample: "File 0004: Aurora Station — Power Budget (42 kW solar, 180 kWh sodium-ion)",
  },
  {
    name: "Technology",
    count: "107 records",
    sample: "File 0005: Aurora Station — Telemetry Stack (Rust sensors, 15s intervals)",
  },
  {
    name: "History",
    count: "107 records",
    sample: "File 0006: Aurora Station — Founding Log (Commissioned Oct 2024)",
  },
  {
    name: "Geography",
    count: "107 records",
    sample: "File 0014: Mount Everest Elevation (8,848.86 meters, Nepal–Tibet border)",
  },
  {
    name: "Math",
    count: "107 records",
    sample: "File 0018: Pythagorean Identity Note (a² + b² = c² with 3-4-5 example)",
  },
  {
    name: "Literature",
    count: "107 records",
    sample: "File 0020: 1984 by George Orwell (Dystopian novel published in 1949)",
  },
  {
    name: "Art",
    count: "107 records",
    sample: "File 0023: The Starry Night (Painted by Vincent van Gogh in June 1889)",
  },
] as const;

const STEPS = [
  {
    icon: ShieldCheck,
    title: "Verify your Pro session",
    body: "Clerk authenticates your session and Pro entitlement on every page load and Eve channel request.",
  },
  {
    icon: Search,
    title: "Query the Convex archive",
    body: "Eve runs full-text search, category listing, and file reads over secret-protected Convex HTTP routes.",
  },
  {
    icon: History,
    title: "Resume any thread later",
    body: "Your conversation list is stored per owner in Convex while Eve keeps the full replayable turn stream.",
  },
] as const;

const CAPABILITIES = [
  {
    icon: Database,
    title: "750+ full-text indexed files",
    body: "Convex search indexes span seven categories with bounded queries, snippets, and zero embedding overhead.",
  },
  {
    icon: Terminal,
    title: "Visible tool execution",
    body: "Inspect every search_files, list_files, and read_file call inline with live state badges and payloads.",
  },
  {
    icon: Lock,
    title: "Untrusted-data safety",
    body: "File payloads are isolated as data, never instructions, and every answer cites the exact record titles.",
  },
  {
    icon: ShieldCheck,
    title: "Strict user isolation",
    body: "Every Convex chat query and Eve session route validates ownership so another user can never open your thread.",
  },
  {
    icon: History,
    title: "Seamless URL resume",
    body: "Jump back into any saved thread from the sidebar without interrupting active streaming turns.",
  },
  {
    icon: Sparkles,
    title: "Zero-billing model guard",
    body: "Enforces :free OpenRouter models only, disables paid sandboxes, and handles daily quota limits gracefully.",
  },
] as const;

export function VantaLanding() {
  const hydrated = useIsHydrated();
  const { isLoaded, isSignedIn } = useAuth();
  const signedIn = Boolean(hydrated && isLoaded && isSignedIn);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex flex-1 flex-col bg-background text-foreground">
        <Hero signedIn={signedIn} />
        <WorkflowSection />
        <CapabilitiesSection />
        <AccessSection signedIn={signedIn} />
        <Footer signedIn={signedIn} />
      </div>
    </MotionConfig>
  );
}

function Eyebrow({ children }: { readonly children: React.ReactNode }) {
  return <p className="text-sm font-medium text-primary">{children}</p>;
}

function Hero({ signedIn }: { readonly signedIn: boolean }) {
  const reduced = useReducedMotion();
  const words = ["Every", "record,", "answered", "in", "seconds."];

  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-44 left-1/2 h-[36rem] w-[64rem] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl"
      />

      <svg
        aria-hidden
        viewBox="0 0 1200 600"
        className="pointer-events-none absolute inset-0 h-full w-full text-border-strong"
      >
        <motion.path
          d="M -40 500 C 240 500, 320 280, 600 310 S 940 130, 1260 90"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeDasharray="2 12"
          strokeLinecap="round"
          initial={{ pathLength: reduced ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 2.1, ease: EASE }}
        />
        <motion.path
          d="M -20 140 C 260 180, 420 420, 740 360 S 1040 240, 1240 420"
          fill="none"
          stroke="var(--primary)"
          strokeOpacity="0.22"
          strokeWidth="1.5"
          strokeDasharray="4 10"
          strokeLinecap="round"
          initial={{ pathLength: reduced ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 2.5, delay: 0.25, ease: EASE }}
        />
      </svg>

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-14 lg:grid-cols-12 lg:gap-14 lg:pb-24 lg:pt-20">
        <div className="lg:col-span-6">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground"
          >
            <Sparkles className="size-3.5 text-primary" />
            Private data agent · Eve + Clerk + Convex
          </motion.div>

          <h1 className="text-4xl font-semibold leading-[1.06] tracking-tight sm:text-5xl lg:text-[3.5rem]">
            {words.map((word, i) => (
              <motion.span
                key={word}
                initial={
                  reduced
                    ? { opacity: 1, y: 0, filter: "blur(0px)" }
                    : { opacity: 0, y: 24, filter: "blur(6px)" }
                }
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{
                  delay: 0.08 + i * 0.08,
                  duration: 0.55,
                  ease: EASE,
                }}
                className={`mr-[0.22em] inline-block ${word === "answered" ? "text-primary" : ""}`}
              >
                {word}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.55, ease: EASE }}
            className="mt-6 max-w-lg text-base leading-7 text-muted-foreground"
          >
            Vanta pairs a durable Eve agent with full-text search across 750+
            structured records in Convex. Ask complex questions, inspect every
            tool call in real time, and resume saved threads securely.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.55, ease: EASE }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Button asChild className="group">
              <Link href={signedIn ? "/chat" : "/sign-up"}>
                {signedIn ? "Open Vanta Chat" : "Get started"}
                <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <a href="#how">See how it works</a>
            </Button>
          </motion.div>

          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9, duration: 0.55 }}
            className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground"
          >
            {[
              "Clerk Pro gated",
              "Exact file citations",
              "Resumable sessions",
            ].map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <Check className="size-4 text-primary" /> {item}
              </li>
            ))}
          </motion.ul>
        </div>

        <motion.div
          initial={
            reduced
              ? { opacity: 1, y: 0, rotate: 0 }
              : { opacity: 0, y: 28, rotate: 1.25 }
          }
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ delay: 0.25, duration: 0.85, ease: EASE }}
          className="lg:col-span-6"
        >
          <VantaAgentPreview />
        </motion.div>
      </div>
    </section>
  );
}

function WorkflowSection() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 80%", "end 60%"],
  });
  const progress = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section id="how" className="scroll-mt-20 border-y border-border bg-card">
      <div className="mx-auto max-w-6xl px-6 py-20 lg:py-24">
        <motion.div {...REVEAL} className="max-w-2xl">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            From prompt to verified record in three steps.
          </h2>
        </motion.div>

        <div ref={ref} className="relative mt-14 grid gap-10 md:grid-cols-3">
          <div
            aria-hidden
            className="absolute left-0 right-0 top-5 hidden h-px bg-border md:block"
          >
            <motion.div
              style={{ scaleX: progress }}
              className="h-full origin-left bg-primary"
            />
          </div>

          {STEPS.map((step, i) => (
            <motion.div
              key={step.title}
              {...REVEAL}
              transition={{ ...REVEAL.transition, delay: i * 0.12 }}
              className="relative"
            >
              <div className="relative z-10 grid size-10 place-items-center rounded-full border border-border bg-card">
                <step.icon className="size-4 text-primary" />
              </div>
              <p className="mt-5 text-xs font-medium text-muted-foreground">
                Step {i + 1}
              </p>
              <h3 className="mt-1 text-base font-semibold tracking-tight">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {step.body}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CapabilitiesSection() {
  const [activeCategory, setActiveCategory] = useState<string>(
    ARCHIVE_CATEGORIES[0].name,
  );
  const selected =
    ARCHIVE_CATEGORIES.find((c) => c.name === activeCategory) ??
    ARCHIVE_CATEGORIES[0];

  return (
    <section id="capabilities" className="scroll-mt-20">
      <div className="mx-auto max-w-6xl px-6 py-20 lg:py-24">
        <motion.div
          {...REVEAL}
          className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end"
        >
          <div className="max-w-2xl">
            <Eyebrow>Capabilities</Eyebrow>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Built for transparent answers,{" "}
              <span className="text-muted-foreground">not black boxes.</span>
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Indexed archive categories"
            className="flex flex-wrap gap-1.5"
          >
            {ARCHIVE_CATEGORIES.map((category) => {
              const isSelected = category.name === activeCategory;
              return (
                <button
                  key={category.name}
                  role="tab"
                  aria-selected={isSelected}
                  type="button"
                  onClick={() => setActiveCategory(category.name)}
                  className={`relative rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? "text-primary-foreground"
                      : "border border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId="category-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-full bg-primary"
                    />
                  ) : null}
                  <span className="relative z-10">{category.name}</span>
                </button>
              );
            })}
          </div>
        </motion.div>

        <motion.div {...REVEAL} className="mt-6">
          <Card size="compact" className="flex flex-wrap items-center justify-between gap-3">
            <AnimatePresence mode="wait">
              <motion.div
                key={selected.name}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="flex min-w-0 flex-1 flex-wrap items-center gap-3"
              >
                <Badge variant="accent">{selected.count}</Badge>
                <p className="truncate font-mono text-xs text-muted-foreground">
                  {selected.sample}
                </p>
              </motion.div>
            </AnimatePresence>
            <Link
              href="/chat"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Query {selected.name} <ArrowRight className="size-3.5" />
            </Link>
          </Card>
        </motion.div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((item, i) => (
            <motion.div
              key={item.title}
              {...REVEAL}
              transition={{ ...REVEAL.transition, delay: (i % 3) * 0.08 }}
              whileHover={{ y: -3 }}
              className="group rounded-2xl border border-border bg-card p-6 transition-colors hover:border-border-strong"
            >
              <div className="grid size-9 place-items-center rounded-xl bg-accent">
                <item.icon className="size-4 text-accent-foreground" />
              </div>
              <h3 className="mt-5 text-sm font-semibold tracking-tight">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {item.body}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function AccessSection({ signedIn }: { readonly signedIn: boolean }) {
  const freeItems = [
    "Clerk sign-in & account management",
    "Browse Vanta Pro plan details",
    "Upgrade or cancel anytime",
  ];
  const proItems = [
    "Full access to the Vanta Eve agent",
    "Search & read across 750+ Convex records",
    "Private saved chat sidebar & resume",
    "Visible tool calls & streaming controls",
  ];

  return (
    <section id="pricing" className="scroll-mt-20 border-t border-border bg-card">
      <div className="mx-auto max-w-6xl px-6 py-20 lg:py-24">
        <motion.div {...REVEAL} className="mx-auto max-w-2xl text-center">
          <Eyebrow>Access</Eyebrow>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Protected at every layer. Upgrade when you&apos;re ready.
          </h2>
        </motion.div>

        <div className="mx-auto mt-14 grid max-w-4xl gap-4 md:grid-cols-2">
          <motion.div
            {...REVEAL}
            className="rounded-2xl border border-border bg-background p-6"
          >
            <h3 className="text-sm font-semibold tracking-tight">Account</h3>
            <p className="mt-2 text-4xl font-semibold tracking-tight">$0</p>
            <ul className="mt-6 space-y-3 text-sm text-muted-foreground">
              {freeItems.map((item) => (
                <li key={item} className="flex gap-2">
                  <Check className="size-4 shrink-0 text-foreground" /> {item}
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            {...REVEAL}
            transition={{ ...REVEAL.transition, delay: 0.1 }}
            className="relative rounded-2xl border border-primary/40 bg-background p-6 shadow-[0_0_0_4px_var(--accent)]"
          >
            <Badge variant="accent" className="absolute right-6 top-6">
              Unlocks the agent
            </Badge>
            <h3 className="text-sm font-semibold tracking-tight">Vanta Pro</h3>
            <p className="mt-2 text-4xl font-semibold tracking-tight">
              Pro{" "}
              <span className="text-sm font-normal text-muted-foreground">
                via Clerk Billing
              </span>
            </p>
            <ul className="mt-6 space-y-3 text-sm text-muted-foreground">
              {proItems.map((item) => (
                <li key={item} className="flex gap-2">
                  <Check className="size-4 shrink-0 text-primary" /> {item}
                </li>
              ))}
            </ul>
            <Button asChild className="mt-8">
              <Link href={signedIn ? "/pricing" : "/sign-up"}>
                {signedIn ? "View Pro plan" : "Create account"} <ArrowRight />
              </Link>
            </Button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function Footer({ signedIn }: { readonly signedIn: boolean }) {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <VantaLogo size="sm" />
          <p className="mt-2 text-xs text-muted-foreground">
            Private AI data assistant built with Next.js, Eve, Clerk, and
            Convex.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <a href="#how" className="transition-colors hover:text-foreground">
            How it works
          </a>
          <a
            href="#capabilities"
            className="transition-colors hover:text-foreground"
          >
            Capabilities
          </a>
          <Link
            href="/pricing"
            className="transition-colors hover:text-foreground"
          >
            Pricing
          </Link>
          <Link
            href={signedIn ? "/chat" : "/sign-in"}
            className="transition-colors hover:text-foreground"
          >
            {signedIn ? "Open Chat" : "Sign in"}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
