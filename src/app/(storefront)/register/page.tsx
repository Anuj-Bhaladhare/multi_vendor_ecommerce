import type { Metadata } from "next";
import { Package, ShieldCheck, Store } from "lucide-react";
import { AuthSplit } from "@/features/auth/components/AuthSplit";
import { RegisterForm } from "@/features/auth/components/CustomerAuthForms";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <AuthSplit
      eyebrow="Join Stoa"
      headline="Independent makers. One easy checkout."
      points={[
        { icon: Store, title: "Shop independent sellers", body: "Every product shows exactly which seller it ships from." },
        { icon: Package, title: "One order, tracked per seller", body: "Each seller’s package gets its own tracking and status." },
        { icon: ShieldCheck, title: "Secure Stripe checkout", body: "Pay once for your whole cart — cards, Apple Pay, Google Pay." },
      ]}
    >
      <RegisterForm />
    </AuthSplit>
  );
}
