import "server-only";

import { Prisma } from "@/generated/prisma/client";
import type { LedgerAccount, LedgerEntryType, LedgerStatus } from "@/generated/prisma/enums";
import { db, type Tx } from "@/lib/db";

// The ledger is append-only (CLAUDE.md §12.6, doc §8.10): rows are only inserted; afterwards just
// status and payout_id change (enforced by the ledger_entries_append_only trigger).
// Wallets and finance reports read the ledger, never ad-hoc sums of orders.

export interface LedgerEntryInput {
  account: LedgerAccount;
  /** Required when account = "store". */
  storeId?: string | null;
  orderId?: string | null;
  subOrderId?: string | null;
  entryType: LedgerEntryType;
  /** Signed: + credit, − debit. String or Decimal — never a JS float. */
  amount: Prisma.Decimal | string;
  status: LedgerStatus;
  availableAt?: Date | null;
  couponId?: string | null;
  payoutId?: string | null;
  description?: string | null;
}

export class LedgerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LedgerError";
  }
}

export function toLedgerAmount(amount: Prisma.Decimal | string): Prisma.Decimal {
  let value: Prisma.Decimal;
  try {
    value = new Prisma.Decimal(amount);
  } catch {
    throw new LedgerError(`Invalid ledger amount: ${String(amount)}`);
  }
  if (!value.isFinite()) throw new LedgerError(`Invalid ledger amount: ${String(amount)}`);
  if (value.isZero()) throw new LedgerError("Ledger amounts can't be zero.");
  if (value.decimalPlaces() > 2) throw new LedgerError(`Ledger amounts have at most 2 decimals: ${value.toString()}`);
  if (value.abs().greaterThanOrEqualTo("10000000000")) throw new LedgerError(`Ledger amount out of range: ${value.toString()}`);
  return value;
}

/** Insert ledger rows with the caller's transaction client. Validates everything before writing. */
export async function postLedgerEntries(tx: Tx, entries: readonly LedgerEntryInput[]): Promise<number> {
  if (entries.length === 0) return 0;
  const data = entries.map((e, i) => {
    if (e.account === "store" && !e.storeId) {
      throw new LedgerError(`Entry ${i}: store-account entries need a storeId.`);
    }
    return {
      account: e.account,
      storeId: e.storeId ?? null,
      orderId: e.orderId ?? null,
      subOrderId: e.subOrderId ?? null,
      entryType: e.entryType,
      amount: toLedgerAmount(e.amount),
      status: e.status,
      availableAt: e.availableAt ?? null,
      couponId: e.couponId ?? null,
      payoutId: e.payoutId ?? null,
      description: e.description ?? null,
    };
  });
  const { count } = await tx.ledgerEntry.createMany({ data });
  return count;
}

const DEFAULT_PAYOUT_DELAY_DAYS = 7;

/** platform_settings.payout_delay_days (a JSON number, or `{ "value": n }`), falling back to 7. */
export async function getPayoutDelayDays(client: Tx = db): Promise<number> {
  const setting = await client.platformSetting.findUnique({
    where: { key: "payout_delay_days" },
    select: { value: true },
  });
  const raw = setting?.value;
  const candidate =
    typeof raw === "number" || typeof raw === "string"
      ? Number(raw)
      : raw && typeof raw === "object" && !Array.isArray(raw) && "value" in raw
        ? Number((raw as { value: unknown }).value)
        : NaN;
  return Number.isInteger(candidate) && candidate >= 0 && candidate <= 365 ? candidate : DEFAULT_PAYOUT_DELAY_DAYS;
}

/**
 * Scheduled job (doc §22): on-hold store funds become available N days after the sub-order was
 * delivered (N = payout_delay_days). Returns the number of ledger rows released.
 */
export async function releaseMaturedFunds(client: Tx = db): Promise<{ released: number; delayDays: number }> {
  const delayDays = await getPayoutDelayDays(client);
  const released = await client.$executeRaw`
    UPDATE ledger_entries le
    SET status = 'available'
    FROM sub_orders so
    WHERE le.sub_order_id = so.id
      AND le.account = 'store'
      AND le.status = 'on_hold'
      AND so.status = 'delivered'
      AND so.delivered_at <= now() - make_interval(days => ${delayDays}::int)`;
  return { released, delayDays };
}
