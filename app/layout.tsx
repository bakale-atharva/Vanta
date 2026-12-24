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
import { Button } from "@/components/ui/button";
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
            <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-background/85 px-4 backdrop-blur sm:px-6">
              <div className="flex items-center gap-6">
                <Link
                  href="/"
                  className="rounded-md focus:outline-none"
                >
                  <VantaLogo size="md" />
                </Link>
                <nav
                  aria-label="Primary"
                  className="hidden items-center gap-1 text-sm sm:flex"
                >
                  <Link
                    href="/chat"
                    className="inline-flex h-9 items-center rounded-full px-3 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    Chat
                  </Link>
                  <Link
                    href="/pricing"
                    className="inline-flex h-9 items-center rounded-full px-3 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    Pricing
                  </Link>
                </nav>
              </div>
              <Suspense fallback={<div aria-hidden="true" className="h-9 w-28" />}>
                <Show when="signed-out">
                  <div className="flex items-center gap-2">
                    <SignInButton>
                      <Button variant="ghost" size="sm">
                        Sign in
                      </Button>
                    </SignInButton>
                    <SignUpButton>
                      <Button variant="primary" size="sm">
                        Sign up
                      </Button>
                    </SignUpButton>
                  </div>
                </Show>
                <Show when="signed-in">
                  <div className="flex items-center gap-3">
                    <Button
                      asChild
                      variant="secondary"
                      size="sm"
                      className="h-8 px-3 text-xs sm:hidden"
                    >
                      <Link href="/chat">Chat</Link>
                    </Button>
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
