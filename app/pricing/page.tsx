import { PricingExperience } from "@/components/pricing/pricing-experience";
import { Suspense } from "react";

export default function PricingPage() {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center px-6 py-16">
            <p className="text-sm text-muted-foreground">Loading plans…</p>
          </div>
        }
      >
        <PricingExperience />
      </Suspense>
    </main>
  );
}
