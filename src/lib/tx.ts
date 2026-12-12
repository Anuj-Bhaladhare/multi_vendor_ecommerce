import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { db, type Tx } from "@/lib/db";

export interface SerializableOptions {
  /** Attempts in total, including the first. Default 4. */
  attempts?: number;
  /** Interactive transaction timeout in ms. Default 15 s. */
  timeout?: number;
}

/** Serialization failure (40001) or deadlock (40P01); the adapter reports both as P2034. */
export function isRetryableTxError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") return true;
  const text = error instanceof Error ? `${error.message} ${String((error as { cause?: unknown }).cause ?? "")}` : "";
  return /TransactionWriteConflict|40001|40P01|could not serialize|deadlock detected/i.test(text);
}

/**
 * Run `fn` in a SERIALIZABLE transaction, retrying on serialization failures with jittered backoff.
 * `fn` must be safe to re-run: no side effects outside the transaction (no Stripe calls, no emails).
 */
export async function serializable<T>(fn: (tx: Tx) => Promise<T>, options: SerializableOptions = {}): Promise<T> {
  const attempts = options.attempts ?? 4;
  for (let attempt = 1; ; attempt++) {
    try {
      return await db.$transaction((tx) => fn(tx), {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: options.timeout ?? 15_000,
        maxWait: 5_000,
      });
    } catch (error) {
      if (attempt >= attempts || !isRetryableTxError(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, 20 * 2 ** attempt + Math.random() * 40));
    }
  }
}
