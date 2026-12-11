import type { Metadata } from "next";
import { CheckoutSteps } from "@/features/checkout/components/CheckoutChrome";
import { PaymentView } from "@/features/checkout/components/PaymentView";
import { sellerMeta } from "@/features/checkout/sellers";

export const metadata: Metadata = { title: "Payment" };

export default async function PaymentPage() {
  const sellers = await sellerMeta();
  return (
    <main className="mx-auto flex max-w-page flex-col gap-6 px-[var(--gutter)] pt-6">
      <CheckoutSteps current={2} />
      <h1 className="sr-only">Payment</h1>
      <PaymentView sellers={sellers} />
    </main>
  );
}
