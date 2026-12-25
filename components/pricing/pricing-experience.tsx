"use client";

import { useIsHydrated } from "@/components/marketing/use-is-hydrated";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Show, SignInButton, SignUpButton, useAuth } from "@clerk/nextjs";
import {
  CheckoutButton,
  SubscriptionDetailsButton,
  usePlans,
  useSubscription,
} from "@clerk/nextjs/experimental";
import {
  ArrowRight,
  Check,
  Database,
  Lock,
  Minus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type BillingPeriod = "month" | "annual";

const EASE = [0.22, 1, 0.36, 1] as const;

const FREE_CHECKLIST = [
  "Clerk authentication & profile security",
  "Preview Vanta capabilities & archive categories",
  "Upgrade or cancel Pro anytime in one click",
] as const;

const PRO_CHECKLIST = [
  {
    title: "Unlimited Vanta Eve Agent Access",
    detail: "Multi-step reasoning and general assistance with streaming turns",
  },
  {
    title: "Full-Text Search Across 750+ Records",
    detail:
      "Query Science, Technology, History, Geography, Math, Literature & Art",
  },
  {
    title: "Exact File Title Citations",
    detail: "Grounded answers referencing every record title used",
  },
  {
    title: "Inline Tool Call Inspection",
    detail:
      "Expandable search_files, list_files, and read_file inputs & outputs",
  },
  {
    title: "Private Saved Chats & Sidebar",
    detail: "Create, rename, and delete threads stored per owner in Convex",
  },
  {
    title: "Resumable Sessions & Mid-Turn Stop",
    detail: "Reopen /chat/[sessionId] anytime and cancel streaming turns live",
  },
  {
    title: "Server-Verified Isolation & Safety",
    detail:
      "Per-user token checks on /eve/v1/* and untrusted-data prompt isolation",
  },
] as const;

const COMPARISON_ROWS = [
  {
    group: "Agent & Knowledge",
    items: [
      { label: "Clerk account & session management", free: true, pro: true },
      { label: "Eve AI assistant turns & streaming", free: false, pro: true },
      { label: "Search & read 750+ Convex records", free: false, pro: true },
      { label: "Markdown replies & tool call previews", free: false, pro: true },
    ],
  },
  {
    group: "Workspace & Privacy",
    items: [
      { label: "Saved conversation sidebar", free: false, pro: true },
      { label: "Rename, delete & resume /chat/[id]", free: false, pro: true },
      { label: "Strict per-owner session isolation", free: true, pro: true },
      { label: "Zero-billing free-model safeguard", free: true, pro: true },
    ],
  },
] as const;

export function PricingExperience() {
  const hydrated = useIsHydrated();
  const router = useRouter();
  const { isLoaded, isSignedIn, has } = useAuth();
  const [period, setPeriod] = useState<BillingPeriod>("month");

  const signedIn = Boolean(hydrated && isLoaded && isSignedIn);
  const isPro = Boolean(signedIn && has?.({ plan: "pro" }));

  const { data: plans, isLoading: plansLoading } = usePlans({ for: "user" });
  const { data: subscription } = useSubscription({
    for: "user",
    enabled: signedIn,
  });

  const proPlan = plans?.find((plan) => plan.slug === "pro");

  const monthlyFormatted = proPlan?.fee?.amountFormatted
    ? `${proPlan.fee.currencySymbol}${proPlan.fee.amountFormatted.replace(/\.00$/, "")}`
    : "$10";
  const annualMonthlyFormatted = proPlan?.annualMonthlyFee?.amountFormatted
    ? `${proPlan.annualMonthlyFee.currencySymbol}${proPlan.annualMonthlyFee.amountFormatted.replace(/\.00$/, "")}`
    : "$8";

  const displayedPrice =
    period === "annual" ? annualMonthlyFormatted : monthlyFormatted;
  const subStatus = subscription?.status;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex flex-1 flex-col overflow-hidden bg-background text-foreground">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-44 left-1/2 h-[32rem] w-[58rem] -translate-x-1/2 rounded-full bg-primary/14 blur-3xl"
        />

        <div className="relative mx-auto w-full max-w-6xl px-6 py-14 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="mx-auto max-w-2xl text-center"
          >
            <Badge variant="accent" className="mb-4">
              <Sparkles className="size-3" /> Vanta Pro · Clerk Billing
            </Badge>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
              Unlock the full{" "}
              <span className="text-primary">Vanta archive</span>.
            </h1>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
              Start with a free account, then upgrade to Pro to chat with the
              Eve assistant, search 750+ curated Convex records, and save your
              conversations.
            </p>

            <div className="mt-8 inline-flex items-center rounded-full border border-border bg-card p-1">
              {(
                [
                  { id: "month", label: "Monthly" },
                  { id: "annual", label: "Annual · Save 20%" },
                ] as const
              ).map((option) => {
                const active = period === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setPeriod(option.id)}
                    className={`relative rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId="pricing-period-pill"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-full bg-primary"
                      />
                    ) : null}
                    <span className="relative z-10">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>

          <div className="mx-auto mt-12 grid max-w-5xl gap-6 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, duration: 0.5, ease: EASE }}
              className="lg:col-span-5"
            >
              <Card className="flex h-full flex-col justify-between p-7">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold tracking-tight">
                      Free
                    </h2>
                    {signedIn && !isPro ? (
                      <Badge variant="secondary">Current plan</Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Explore Vanta and keep your personal account ready.
                  </p>
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-4xl font-semibold tracking-tight">
                      $0
                    </span>
                    <span className="text-sm text-muted-foreground">
                      / forever
                    </span>
                  </div>

                  <ul className="mt-7 space-y-3 text-sm text-muted-foreground">
                    {FREE_CHECKLIST.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 size-4 shrink-0 text-foreground" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 border-t border-border pt-6">
                  <Show when="signed-out">
                    <SignUpButton>
                      <Button variant="secondary" className="w-full">
                        Create free account
                      </Button>
                    </SignUpButton>
                  </Show>
                  <Show when="signed-in">
                    {isPro ? (
                      <SubscriptionDetailsButton for="user">
                        <Button variant="secondary" className="w-full">
                          Manage billing
                        </Button>
                      </SubscriptionDetailsButton>
                    ) : (
                      <Button variant="secondary" disabled className="w-full">
                        Active on your account
                      </Button>
                    )}
                  </Show>
                </div>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16, duration: 0.5, ease: EASE }}
              className="lg:col-span-7"
            >
              <div className="relative flex h-full flex-col justify-between rounded-2xl border border-primary/45 bg-card p-7 shadow-[0_0_0_4px_var(--accent)]">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold tracking-tight">
                        Vanta Pro
                      </h2>
                      <Badge variant="accent">Unlocks the agent</Badge>
                    </div>
                    {isPro ? (
                      <Badge variant="success">
                        Active{subStatus ? ` · ${subStatus}` : ""}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Everything you need for grounded research, tool inspection,
                    and saved conversations.
                  </p>

                  <div className="mt-6 flex flex-wrap items-baseline gap-2">
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={displayedPrice}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18 }}
                        className="text-4xl font-semibold tracking-tight tabular-nums"
                      >
                        {displayedPrice}
                      </motion.span>
                    </AnimatePresence>
                    <span className="text-sm text-muted-foreground">
                      / month
                      {period === "annual" ? " · billed annually" : ""}
                    </span>
                  </div>

                  <ul className="mt-7 grid gap-3.5 sm:grid-cols-2">
                    {PRO_CHECKLIST.map((feature) => (
                      <li
                        key={feature.title}
                        className="flex items-start gap-2.5 text-sm"
                      >
                        <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
                          <Check className="size-3.5" />
                        </span>
                        <div>
                          <p className="font-medium leading-5 text-foreground">
                            {feature.title}
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                            {feature.detail}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-border pt-6">
                  <Show when="signed-out">
                    <SignInButton forceRedirectUrl="/pricing">
                      <Button variant="primary" className="group flex-1">
                        Sign in to upgrade to Pro
                        <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
                      </Button>
                    </SignInButton>
                    <SignUpButton forceRedirectUrl="/pricing">
                      <Button variant="secondary">Create account</Button>
                    </SignUpButton>
                  </Show>
                  <Show when="signed-in">
                    {isPro ? (
                      <>
                        <Button asChild variant="primary" className="flex-1">
                          <Link href="/chat">
                            Open Vanta Chat <ArrowRight />
                          </Link>
                        </Button>
                        <SubscriptionDetailsButton for="user">
                          <Button variant="secondary">
                            Manage subscription
                          </Button>
                        </SubscriptionDetailsButton>
                      </>
                    ) : proPlan?.id ? (
                      <CheckoutButton
                        planId={proPlan.id}
                        planPeriod={period}
                        for="user"
                        newSubscriptionRedirectUrl="/pricing/complete"
                        onSubscriptionComplete={() => {
                          router.push("/pricing/complete");
                        }}
                      >
                        <Button variant="primary" className="group w-full">
                          Upgrade to Vanta Pro
                          <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
                        </Button>
                      </CheckoutButton>
                    ) : (
                      <Button
                        variant="primary"
                        disabled
                        className="w-full"
                      >
                        {plansLoading
                          ? "Loading checkout…"
                          : "Checkout unavailable"}
                      </Button>
                    )}
                  </Show>
                </div>
              </div>
            </motion.div>
          </div>

          <motion.section
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, ease: EASE }}
            aria-label="Plan feature comparison"
            className="mx-auto mt-16 max-w-5xl"
          >
            <Card className="overflow-hidden p-0">
              <div className="grid grid-cols-12 items-center border-b border-border px-6 py-4">
                <h2 className="col-span-8 text-base font-semibold tracking-tight">
                  Compare everything included
                </h2>
                <span className="col-span-2 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Free
                </span>
                <span className="col-span-2 text-center text-xs font-semibold uppercase tracking-wider text-primary">
                  Pro
                </span>
              </div>
              <div className="divide-y divide-border">
                {COMPARISON_ROWS.map((section) => (
                  <div key={section.group} className="px-6 py-4">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-primary">
                      {section.group}
                    </p>
                    <div className="space-y-2.5">
                      {section.items.map((row) => (
                        <div
                          key={row.label}
                          className="grid grid-cols-12 items-center gap-2 text-sm"
                        >
                          <span className="col-span-8 text-foreground/90">
                            {row.label}
                          </span>
                          <span className="col-span-2 flex justify-center">
                            {row.free ? (
                              <Check
                                aria-label="Included in Free"
                                className="size-4 text-muted-foreground"
                              />
                            ) : (
                              <Minus
                                aria-label="Not included in Free"
                                className="size-4 text-muted-foreground/40"
                              />
                            )}
                          </span>
                          <span className="col-span-2 flex justify-center">
                            {row.pro ? (
                              <Check
                                aria-label="Included in Pro"
                                className="size-4 text-primary"
                              />
                            ) : (
                              <Minus
                                aria-label="Not included in Pro"
                                className="size-4 text-muted-foreground/40"
                              />
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                {
                  icon: ShieldCheck,
                  title: "Verified at the server",
                  body: "Clerk Pro entitlements are enforced directly on /eve/v1/* routes, not just in UI redirects.",
                },
                {
                  icon: Database,
                  title: "750+ curated records",
                  body: "Instant Convex full-text search across seven categories with cited record titles.",
                },
                {
                  icon: Lock,
                  title: "Instant cancellation",
                  body: "Manage or cancel your Pro plan anytime from Clerk subscription settings.",
                },
              ].map((note) => (
                <Card key={note.title} size="compact" className="flex gap-3">
                  <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
                    <note.icon className="size-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold">{note.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {note.body}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </motion.section>
        </div>
      </div>
    </MotionConfig>
  );
}
