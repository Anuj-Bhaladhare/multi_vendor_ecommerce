import type { Metadata } from "next";
import { CheckoutSteps } from "@/features/checkout/components/CheckoutChrome";
import { CheckoutForm } from "@/features/checkout/components/CheckoutForm";
import { sellerMeta } from "@/features/checkout/sellers";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const sellers = await sellerMeta();
  return (
    <main className="mx-auto flex max-w-page flex-col gap-6 px-[var(--gutter)] pt-6">
      <CheckoutSteps current={1} />
      <h1 className="sr-only">Shipping and billing</h1>
      <CheckoutForm sellers={sellers} />
    </main>
  );
}
