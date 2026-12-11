"use client";

import { RouteError } from "@/components/data/RouteError";

export default function AccountError(props: { error: Error & { digest?: string }; retry: () => void }) {
  return <RouteError {...props} title="We couldn’t load your account" />;
}
