"use client";

import { RouteError } from "@/components/data/RouteError";

export default function StorefrontError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="mx-auto max-w-page px-[var(--gutter)] py-10">
      <RouteError error={error} retry={retry} />
    </div>
  );
}
