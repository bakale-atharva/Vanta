import { PricingTable } from "@clerk/nextjs";
import { Suspense } from "react";

export default function PricingPage() {
  return (
    <main className="flex flex-1 flex-col items-center gap-8 px-6 py-12">
      <div className="max-w-2xl text-center">
        <h1 className="text-3xl font-semibold tracking-tight">
          Upgrade to Vanta Pro
        </h1>
        <p className="mt-3 text-zinc-600 dark:text-zinc-400">
          Vanta Pro unlocks the data assistant. Cancel anytime.
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading plans…</p>}>
        <PricingTable newSubscriptionRedirectUrl="/pricing/complete" />
      </Suspense>
    </main>
  );
}
