import { num } from "@/lib/format";

// Pagination (CLAUDE.md §12.6): keyset for big lists (orders, products, reviews), page numbers only
// for small admin tables. Pure helpers — callers pass the results into their own Prisma calls.

// ---------------------------------------------------------------------------
// Keyset: ORDER BY created_at DESC, id DESC; cursor = last row's (createdAt, id).
// ---------------------------------------------------------------------------
export interface KeysetCursor {
  createdAt: Date;
  id: string;
}

export interface KeysetPage<T> {
  rows: T[];
  /** Opaque cursor for the next page, or null on the last page. */
  nextCursor: string | null;
}

export const KEYSET_ORDER_BY = [{ createdAt: "desc" }, { id: "desc" }] as const;

export function encodeCursor({ createdAt, id }: KeysetCursor): string {
  return Buffer.from(JSON.stringify([createdAt.toISOString(), id])).toString("base64url");
}

/** Returns null for a missing or malformed cursor (treat as "first page"). */
export function decodeCursor(cursor: string | null | undefined): KeysetCursor | null {
  if (!cursor) return null;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
    if (!Array.isArray(parsed) || parsed.length !== 2) return null;
    const [iso, id] = parsed;
    if (typeof iso !== "string" || typeof id !== "string" || id.length === 0) return null;
    const createdAt = new Date(iso);
    return Number.isNaN(createdAt.getTime()) ? null : { createdAt, id };
  } catch {
    return null;
  }
}

/** `where` fragment for rows strictly after the cursor in (createdAt desc, id desc) order. */
export function keysetWhere(cursor: KeysetCursor | null) {
  if (!cursor) return {};
  return {
    OR: [{ createdAt: { lt: cursor.createdAt } }, { createdAt: cursor.createdAt, id: { lt: cursor.id } }],
  };
}

/**
 * Prisma args for one keyset page. Combine with your filters:
 *   db.product.findMany({ ...keysetArgs(cursor, 20), where: { AND: [filters, keysetArgs(cursor, 20).where] } })
 * or use `keysetArgs(cursor, take, filters)` which does the AND for you.
 */
export function keysetArgs<W extends object>(cursor: string | null | undefined, take: number, where?: W) {
  const after = keysetWhere(decodeCursor(cursor));
  const size = clamp(take, 1, 100);
  return {
    where: where ? { AND: [where, after] } : after,
    orderBy: [...KEYSET_ORDER_BY],
    // One extra row tells us whether there is a next page.
    take: size + 1,
  };
}

/** Trim the extra row fetched by keysetArgs and compute the next cursor. */
export function keysetPage<T extends KeysetCursor>(rows: T[], take: number): KeysetPage<T> {
  const size = clamp(take, 1, 100);
  if (rows.length <= size) return { rows, nextCursor: null };
  const page = rows.slice(0, size);
  const last = page[page.length - 1];
  return { rows: page, nextCursor: encodeCursor(last) };
}

// ---------------------------------------------------------------------------
// Page numbers: small admin tables ("Showing 1–10 of 248").
// ---------------------------------------------------------------------------
export interface PageParams {
  page: number;
  pageSize: number;
}

export interface NumberedPage<T> {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  rangeText: string;
}

export function normalizePage(page: unknown, pageSize: unknown, defaultSize = 10): PageParams {
  const p = Number(page);
  const s = Number(pageSize);
  return {
    page: Number.isInteger(p) && p >= 1 ? p : 1,
    pageSize: Number.isInteger(s) ? clamp(s, 1, 100) : defaultSize,
  };
}

export function pageArgs({ page, pageSize }: PageParams): { skip: number; take: number } {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

export function rangeText(page: number, pageSize: number, total: number): string {
  if (total === 0) return "Showing 0 of 0";
  const from = Math.min((page - 1) * pageSize + 1, total);
  const to = Math.min(page * pageSize, total);
  return `Showing ${num(from)}–${num(to)} of ${num(total)}`;
}

export function numberedPage<T>(rows: T[], total: number, { page, pageSize }: PageParams): NumberedPage<T> {
  return {
    rows,
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
    rangeText: rangeText(page, pageSize, total),
  };
}

/**
 * Run the rows and count queries with the same filters, in parallel:
 *   paginate(params, (a) => db.coupon.findMany({ where, ...a }), () => db.coupon.count({ where }))
 */
export async function paginate<T>(
  params: PageParams,
  findRows: (args: { skip: number; take: number }) => Promise<T[]>,
  count: () => Promise<number>,
): Promise<NumberedPage<T>> {
  const [rows, total] = await Promise.all([findRows(pageArgs(params)), count()]);
  return numberedPage(rows, total, params);
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(Math.max(Math.trunc(n), min), max);
}
