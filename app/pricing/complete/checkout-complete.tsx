"use client";

import { useSession } from "@clerk/nextjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

export function CheckoutComplete() {
  const { session, isLoaded } = useSession();
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const startedRef = useRef(false);
  const mountedRef = useRef(true);

  const refreshAndContinue = useCallback(async () => {
    if (!isLoaded) {
      return;
    }

    if (!session) {
      router.replace("/pricing");
      return;
    }

    setFailed(false);

    try {
      await session.reload();
      if (mountedRef.current) {
        router.replace("/chat");
        router.refresh();
      }
    } catch {
      if (mountedRef.current) {
        setFailed(true);
      }
    }
  }, [isLoaded, router, session]);

  useEffect(() => {
    if (!isLoaded || startedRef.current) {
      return;
    }
    startedRef.current = true;
    void refreshAndContinue();
  }, [isLoaded, refreshAndContinue]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  if (failed) {
    return (
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">We could not refresh your plan</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Your checkout may still have completed. Try refreshing your session
          and opening the chat again.
        </p>
        <button
          type="button"
          onClick={() => void refreshAndContinue()}
          className="mt-4 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background"
        >
          Try again
        </button>
        <p className="mt-3 text-sm">
          <Link href="/pricing" className="underline">
            Back to pricing
          </Link>
        </p>
      </div>
    );
  }

  return (
    <p className="text-sm text-zinc-600 dark:text-zinc-400">
      Finishing your upgrade…
    </p>
  );
}
