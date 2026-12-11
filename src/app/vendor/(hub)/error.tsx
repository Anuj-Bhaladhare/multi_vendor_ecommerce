"use client";

import { RouteError } from "@/components/data/RouteError";

export default function SellerHubError(props: { error: Error & { digest?: string }; retry: () => void }) {
  return <RouteError {...props} title="We couldn’t load this part of the seller hub" />;
}
