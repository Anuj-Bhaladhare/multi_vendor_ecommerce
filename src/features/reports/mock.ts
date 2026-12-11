import type { Payout } from "./types";

/** Stripe Connect payouts already made (preview data). */
export const PAYOUTS: Payout[] = [
  { id: "po_mf_3", storeId: "marlow-and-finch", amount: 8000, status: "Pending", requestedAt: "2026-12-08T10:12" },
  { id: "po_mf_2", storeId: "marlow-and-finch", amount: 25000, status: "Paid", requestedAt: "2026-12-01T09:30" },
  { id: "po_mf_1", storeId: "marlow-and-finch", amount: 60000, status: "Paid", requestedAt: "2026-11-15T14:05" },
];
