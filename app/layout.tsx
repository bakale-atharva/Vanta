import {
  ClerkProvider,
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/nextjs";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { ConvexClientProvider } from "@/components/convex-client-provider";
import { VantaLogo } from "@/components/vanta-logo";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Vanta — Pro Data & Research Assistant",
    template: "%s · Vanta",
  },
  description:
    "Private AI assistant with full-text search across curated Convex records, gated by Clerk Pro.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <ClerkProvider>
          <ConvexClientProvider>
            <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-black/[.08] bg-white px-4 sm:px-6 dark:border-white/[.145] dark:bg-black">
              <div className="flex items-center gap-6">
                <Link
                  href="/"
                  className="rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500"
                >
                  <VantaLogo size="md" />
                </Link>
                <nav aria-label="Primary" className="hidden items-center gap-4 text-sm sm:flex">
                  <Link
                    href="/chat"
                    className="font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
                  >
                    Chat
                  </Link>
                  <Link
                    href="/pricing"
                    className="font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50"
                  >
                    Pricing
                  </Link>
                </nav>
              </div>
              <Suspense fallback={<div aria-hidden="true" className="h-9 w-28" />}>
                <Show when="signed-out">
                  <div className="flex items-center gap-2">
                    <SignInButton>
                      <button
                        type="button"
                        className="rounded-full px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-black/[.04] dark:text-zinc-50 dark:hover:bg-white/[.08]"
                      >
                        Sign in
                      </button>
                    </SignInButton>
                    <SignUpButton>
                      <button
                        type="button"
                        className="rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
                      >
                        Sign up
                      </button>
                    </SignUpButton>
                  </div>
                </Show>
                <Show when="signed-in">
                  <div className="flex items-center gap-3">
                    <Link
                      href="/chat"
                      className="rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-100 sm:hidden dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                      Chat
                    </Link>
                    <UserButton />
                  </div>
                </Show>
              </Suspense>
            </header>
            {children}
          </ConvexClientProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
