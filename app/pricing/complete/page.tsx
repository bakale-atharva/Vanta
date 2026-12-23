import { Suspense } from "react";
import { CheckoutComplete } from "./checkout-complete";

export default function PricingCompletePage() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-12">
      <Suspense fallback={<p>Finishing your upgrade…</p>}>
        <CheckoutComplete />
      </Suspense>
    </main>
  );
}
