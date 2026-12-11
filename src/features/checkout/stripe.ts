/**
 * Minimal Stripe REST boundary (server only). Uses fetch so no SDK dependency is needed.
 * Active only when STRIPE_SECRET_KEY is set; otherwise callers must refuse to take payment.
 */
const API = "https://api.stripe.com/v1";

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

type Params = Record<string, unknown>;

function encode(params: Params, prefix = "", out = new URLSearchParams()): URLSearchParams {
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((item, i) => (typeof item === "object" ? encode(item as Params, `${key}[${i}]`, out) : out.append(`${key}[${i}]`, String(item))));
    else if (typeof v === "object") encode(v as Params, key, out);
    else out.append(key, String(v));
  }
  return out;
}

export class StripeError extends Error {
  constructor(message: string, readonly code: string, readonly status: number) {
    super(message);
  }
}

export async function stripeRequest<T>(method: "GET" | "POST", path: string, params: Params = {}, idempotencyKey?: string): Promise<T> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new StripeError("Stripe is not configured", "stripe_not_configured", 503);
  const body = encode(params).toString();
  const url = method === "GET" && body ? `${API}${path}?${body}` : `${API}${path}`;
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/x-www-form-urlencoded",
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: method === "POST" ? body : undefined,
      cache: "no-store",
    });
  } catch {
    throw new StripeError("Couldn’t reach Stripe", "stripe_unreachable", 502);
  }
  const json = (await res.json().catch(() => ({}))) as { error?: { message?: string; code?: string } } & T;
  if (!res.ok) throw new StripeError(json.error?.message ?? "Stripe request failed", json.error?.code ?? "stripe_error", res.status);
  return json;
}

export interface StripeCheckoutSession {
  id: string;
  url: string | null;
  payment_status: "paid" | "unpaid" | "no_payment_required";
  status: "open" | "complete" | "expired";
  amount_total: number | null;
  currency: string;
  created: number;
  customer_details: { email: string | null; name: string | null } | null;
  metadata: Record<string, string>;
  line_items?: { data: { description: string; quantity: number; amount_total: number }[] };
}
