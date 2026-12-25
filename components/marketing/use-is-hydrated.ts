"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** True only after hydration so auth-dependent CTAs never mismatch SSR. */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
