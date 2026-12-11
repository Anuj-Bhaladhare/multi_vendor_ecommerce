/** Formatting helpers. Money is stored as integer cents and formatted only here. */

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export function money(cents: number): string {
  return usd.format(cents / 100);
}

/** `$348` when whole dollars, `$17.50` otherwise — used on product cards. */
export function price(cents: number): string {
  return cents % 100 === 0 ? usdWhole.format(cents / 100) : usd.format(cents / 100);
}

/** Axis/summary format: `$12.3k`. */
export function compactMoney(cents: number): string {
  const d = cents / 100;
  if (Math.abs(d) >= 1_000_000) return `$${trim(d / 1_000_000)}M`;
  if (Math.abs(d) >= 1000) return `$${trim(d / 1000)}k`;
  return `$${trim(d)}`;
}

function trim(n: number): string {
  return n.toFixed(1).replace(/\.0$/, "");
}

export function num(n: number): string {
  return n.toLocaleString("en-US");
}

/** `4.3k` style counts for review totals. */
export function kfmt(n: number): string {
  return n >= 1000 ? `${trim(n / 1000)}k` : String(n);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** `10 Dec 2026` — takes an ISO date string so output is stable on server and client. */
export function fmtDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** `10 Dec 2026, 09:00 AM` */
export function fmtDateTime(iso: string): string {
  const time = iso.slice(11, 16);
  if (!time) return fmtDate(iso);
  const [h, min] = time.split(":").map(Number);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${fmtDate(iso)}, ${String(h12).padStart(2, "0")}:${String(min).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export function percent(n: number, digits = 0): string {
  return `${n.toFixed(digits)}%`;
}

export function discountLabel(priceCents: number, compareCents?: number): string {
  if (!compareCents || compareCents <= priceCents) return "";
  return `−${Math.round((1 - priceCents / compareCents) * 100)}%`;
}
