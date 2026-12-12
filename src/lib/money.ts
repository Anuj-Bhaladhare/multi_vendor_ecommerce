import { z } from "zod";

import { Prisma } from "@/generated/prisma/client";

// Server-side money maths (CLAUDE.md §7): Prisma.Decimal only, 2 decimals, half-up rounding.

export type Money = Prisma.Decimal;
export const ZERO: Money = new Prisma.Decimal(0);

export function dec(value: Prisma.Decimal | string | number): Money {
  return new Prisma.Decimal(value);
}

export function round2(value: Money): Money {
  return value.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

export function percentOf(value: Money, percent: Money | string | number): Money {
  return round2(value.mul(percent).div(100));
}

export function sumMoney<T>(items: readonly T[], pick: (item: T) => Money): Money {
  return items.reduce((total, item) => total.plus(pick(item)), ZERO);
}

/** Integer cents for the Stripe API boundary. */
export function toCents(value: Money): number {
  return round2(value).mul(100).toNumber();
}

export function fromCents(cents: number): Money {
  return dec(cents).div(100);
}

/** zod: a money amount as a string ("12", "12.5", "12.50"), 0 ≤ x < 10^10, at most 2 decimals. */
export const moneyString = z
  .string()
  .trim()
  .regex(/^\d{1,10}(\.\d{1,2})?$/, "Enter an amount like 12.50.");

export const positiveMoneyString = moneyString.refine((v) => dec(v).greaterThan(0), "Must be more than 0.");
