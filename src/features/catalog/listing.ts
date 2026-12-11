import type { ProductQuery, ProductSort } from "./types";

export const SORTS: [ProductSort, string][] = [["rec", "Recommended"], ["new", "Newest"], ["low", "Price: low to high"], ["high", "Price: high to low"], ["rating", "Top rated"], ["reviews", "Most reviewed"]];
export const QUICK: [NonNullable<ProductQuery["quick"]>, string][] = [["all", "All products"], ["sale", "On sale"], ["top", "Rated 4.7★ +"], ["under", "Under $100"]];
export const PRICE_MAX = 500;
export const PAGE_SIZE = 24;

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const list = (v: string | string[] | undefined) => one(v).split(",").map((s) => s.trim()).filter(Boolean);

/** Parses listing search params into a ProductQuery (URL is the source of truth). */
export function parseListingParams(sp: SP): ProductQuery & { page: number } {
  const sort = one(sp.sort) as ProductSort;
  const quick = one(sp.quick) as ProductQuery["quick"];
  const min = Number(one(sp.min));
  const max = Number(one(sp.max));
  return {
    q: one(sp.q) || undefined,
    kind: one(sp.kind) || undefined,
    brands: list(sp.brand),
    sellers: list(sp.seller),
    min: Number.isFinite(min) && one(sp.min) !== "" ? min : undefined,
    max: Number.isFinite(max) && one(sp.max) !== "" ? max : undefined,
    quick: QUICK.some(([k]) => k === quick) ? quick : "all",
    sort: SORTS.some(([k]) => k === sort) ? sort : "rec",
    page: Math.max(1, Number(one(sp.page)) || 1),
  };
}
