import { Prisma } from "@/generated/prisma/client";

/**
 * Serialisable shape of a value read through Prisma: Decimal and bigint become strings, Date becomes
 * an ISO string. Use it for props passed from Server Components to Client Components.
 */
export type Plain<T> = T extends Prisma.Decimal
  ? string
  : T extends bigint
    ? string
    : T extends Date
      ? string
      : T extends Uint8Array
        ? never
        : T extends readonly (infer U)[]
          ? Plain<U>[]
          : T extends object
            ? { [K in keyof T]: Plain<T[K]> }
            : T;

export interface WalkOptions {
  /** What to do with binary values (Bytes columns). Default: throw. */
  onBinary?: (key: string | undefined) => unknown;
  /** Replace the value of a key before it is converted (used for redaction). */
  replaceKey?: (key: string) => { replace: true; value: unknown } | undefined;
}

function isDecimal(value: unknown): value is Prisma.Decimal {
  return value instanceof Prisma.Decimal || Prisma.Decimal.isDecimal(value);
}

/** Money/rates keep at least 2 decimals: Decimal("12.5") → "12.50", Decimal("8.125") → "8.125". */
export function decimalToString(value: Prisma.Decimal): string {
  return value.toFixed(Math.max(2, value.decimalPlaces()));
}

export function walkPlain(value: unknown, options: WalkOptions = {}, key?: string): unknown {
  if (value === null || value === undefined) return value;
  if (isDecimal(value)) return decimalToString(value);
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Uint8Array) {
    if (options.onBinary) return options.onBinary(key);
    throw new TypeError(
      `Binary field${key ? ` "${key}"` : ""} can't be serialised for the client. Leave it out of the select.`,
    );
  }
  if (Array.isArray(value)) return value.map((item) => walkPlain(item, options, key));
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      const replaced = options.replaceKey?.(k);
      out[k] = replaced ? replaced.value : walkPlain(v, options, k);
    }
    return out;
  }
  return value;
}

/** Convert Prisma results to plain JSON-safe data for Client Components. Throws on Bytes fields. */
export function toPlain<T>(value: T): Plain<T> {
  return walkPlain(value) as Plain<T>;
}
