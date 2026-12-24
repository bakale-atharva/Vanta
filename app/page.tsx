import { VantaLogo } from "@/components/vanta-logo";
import { Show, SignInButton, SignUpButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";

const CATEGORIES = [
  "Science",
  "Technology",
  "History",
  "Geography",
  "Math",
  "Literature",
  "Art",
] as const;

const HIGHLIGHTS = [
  {
    title: "Curated record search",
    body: "Queries 750+ structured records in Convex with full-text search, category filters, and exact source citations.",
  },
  {
    title: "Private Pro workspace",
    body: "Every Eve agent route and Convex chat record is verified per user against Clerk sign-in and Pro entitlement.",
  },
  {
    title: "Durable session resume",
    body: "Reopen any saved conversation from your sidebar with live streaming, stop controls, and visible tool activity.",
  },
] as const;

export default function Home() {
  return (
    <main className="flex flex-1 flex-col bg-zinc-50 dark:bg-black">
      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-6 py-12 lg:grid-cols-12 lg:gap-12 lg:py-20">
        <section className="flex flex-col gap-6 lg:col-span-7">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
            <span
              className="h-2 w-2 rounded-full bg-sky-500"
              aria-hidden="true"
            />
            Vanta Pro · Powered by Eve, Clerk &amp; Convex
          </div>

          <div className="flex items-center gap-3">
            <VantaLogo size="lg" showWordmark={false} />
            <h1 className="text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl dark:text-zinc-50">
              Your private data assistant.
            </h1>
          </div>

          <p className="max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            Vanta pairs a durable Eve agent with full-text search across
            750+ curated knowledge records in Convex. Ask general questions,
            inspect records with visible tool calls, and resume saved
            conversations anytime.
          </p>

          <Suspense
            fallback={
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/chat"
                  className="inline-flex h-11 items-center justify-center rounded-full bg-foreground px-6 text-sm font-medium text-background"
                >
                  Open Chat
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex h-11 items-center justify-center rounded-full border border-zinc-300 px-6 text-sm font-medium text-zinc-900 dark:border-zinc-700 dark:text-zinc-100"
                >
                  View Pro Plan
                </Link>
              </div>
            }
          >
            <div className="flex flex-wrap items-center gap-3">
              <Show when="signed-in">
                <Link
                  href="/chat"
                  className="inline-flex h-11 items-center justify-center rounded-full bg-foreground px-6 text-sm font-medium text-background transition-opacity hover:opacity-90"
                >
                  Open Chat
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex h-11 items-center justify-center rounded-full border border-zinc-300 bg-white px-6 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-900"
                >
                  Manage Pro Plan
                </Link>
              </Show>
              <Show when="signed-out">
                <SignUpButton>
                  <button
                    type="button"
                    className="inline-flex h-11 items-center justify-center rounded-full bg-foreground px-6 text-sm font-medium text-background transition-opacity hover:opacity-90"
                  >
                    Get started
                  </button>
                </SignUpButton>
                <SignInButton>
                  <button
                    type="button"
                    className="inline-flex h-11 items-center justify-center rounded-full border border-zinc-300 bg-white px-6 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-900"
                  >
                    Sign in
                  </button>
                </SignInButton>
                <Link
                  href="/pricing"
                  className="inline-flex h-11 items-center justify-center px-3 text-sm font-medium text-zinc-600 underline-offset-4 hover:underline dark:text-zinc-400"
                >
                  View Pro Plan
                </Link>
              </Show>
            </div>
          </Suspense>

          <div className="flex flex-wrap gap-2 pt-2">
            {CATEGORIES.map((category) => (
              <span
                key={category}
                className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400"
              >
                {category}
              </span>
            ))}
          </div>
        </section>

        <aside className="flex flex-col gap-4 lg:col-span-5">
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <div className="mb-4 flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-900">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Built-in capabilities
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                Free-model guard
              </span>
            </div>
            <div className="space-y-4">
              {HIGHLIGHTS.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 dark:border-zinc-800/80 dark:bg-zinc-900/50"
                >
                  <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
