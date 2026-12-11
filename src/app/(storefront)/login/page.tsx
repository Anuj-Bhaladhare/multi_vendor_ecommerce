import type { Metadata } from "next";
import { Bot, Heart, PackageSearch } from "lucide-react";
import { AuthSplit } from "@/features/auth/components/AuthSplit";
import { LoginForm } from "@/features/auth/components/CustomerAuthForms";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <AuthSplit
      eyebrow="Stoa account"
      headline="Good to see you again."
      points={[
        { icon: PackageSearch, title: "Track every package", body: "See each seller’s shipment on one timeline." },
        { icon: Heart, title: "Your wishlist, saved", body: "Pick up where you left off on any device." },
        { icon: Bot, title: "Stoa Assist, 24/7", body: "Instant answers on orders, returns and sellers." },
      ]}
    >
      <LoginForm />
    </AuthSplit>
  );
}
