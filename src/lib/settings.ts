import "server-only";

import { db, type Tx } from "@/lib/db";

/** Numeric platform setting (`platform_settings.value` is a JSON number, or `{ "value": n }`). */
export async function getNumberSetting(key: string, fallback: number, client: Tx = db): Promise<number> {
  const row = await client.platformSetting.findUnique({ where: { key }, select: { value: true } });
  const raw = row?.value;
  const value =
    typeof raw === "number" || typeof raw === "string"
      ? Number(raw)
      : raw && typeof raw === "object" && !Array.isArray(raw) && "value" in raw
        ? Number((raw as { value: unknown }).value)
        : NaN;
  return Number.isFinite(value) ? value : fallback;
}
