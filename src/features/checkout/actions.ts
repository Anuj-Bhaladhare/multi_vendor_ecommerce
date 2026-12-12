"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getProduct, isPublic } from "@/features/catalog/api";
import { runAction, type ActionResult } from "@/lib/action";
import { getCustomerUserId } from "@/lib/auth/permissions";
import { validateAddress, type CheckoutAddress } from "./address";
import { priceCart, type PricedLine, type ShipKey } from "./pricing";
import { createPaymentIntent } from "./payment-intent";
import { placeOrderForCustomer, type PlacedOrder } from "./place-order";
import type { PlaceOrderInput } from "./schema";
import { isStripeConfigured, StripeError, stripeRequest, type StripeCheckoutSession } from "./stripe";

export interface CheckoutLineInput {
  productId: string;
  variant: string;
  qty: number;
}

export interface StartCheckoutInput {
  lines: CheckoutLineInput[];
  shipping: Record<string, ShipKey>;
  address: CheckoutAddress;
  agreed: boolean;
  /** Client-generated per attempt; makes double submits idempotent at Stripe. */
  attemptId: string;
}

export type StartCheckoutResult =
  | { ok: true; url: string }
  | { ok: false; code: string; title: string; message: string; problems?: string[] };

/**
 * Re-prices the cart from the catalogue (client prices are never trusted), then creates a
 * Stripe Checkout Session. Card details are only ever entered on Stripe's hosted page.
 */
export async function startCheckout(input: StartCheckoutInput): Promise<StartCheckoutResult> {
  if (!input.agreed) return { ok: false, code: "terms", title: "Accept the terms to continue", message: "Please accept the terms to place your order." };
  if (Object.keys(validateAddress(input.address)).length) return { ok: false, code: "address", title: "Check your shipping details", message: "Some shipping fields need attention. Go back to shipping and fix them." };
  if (!input.lines.length || input.lines.length > 100) return { ok: false, code: "empty", title: "Nothing to pay for", message: "Your cart has no selected items." };

  const problems: string[] = [];
  const priced: PricedLine[] = [];
  for (const l of input.lines) {
    const p = await getProduct(l.productId);
    const qty = Math.floor(l.qty);
    if (!p || !isPublic(p)) { problems.push("An item in your cart is no longer available."); continue; }
    if (qty < 1) continue;
    if (p.stock !== null && p.stock < qty) { problems.push(`${p.name}: only ${p.stock} left.`); continue; }
    priced.push({ productId: p.id, storeId: p.storeId, seller: p.seller, name: p.name, variant: String(l.variant).slice(0, 80), qty, price: p.price, compareAt: p.compareAt });
  }
  if (problems.length) return { ok: false, code: "cart_changed", title: "Your cart changed", message: "Some items changed since you added them. Review your cart before paying.", problems };

  const totals = priceCart(priced, input.shipping);

  if (!isStripeConfigured()) {
    return { ok: false, code: "stripe_not_configured", title: "Online payments aren’t set up yet", message: "This store isn’t connected to Stripe, so no order was placed and you haven’t been charged." };
  }

  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const lineItems = [
    ...priced.map((l) => ({ quantity: l.qty, price_data: { currency: "usd", unit_amount: l.price, product_data: { name: l.name, description: `${l.variant ? `${l.variant} · ` : ""}Sold by ${l.seller}` } } })),
    ...totals.groups.filter((g) => g.shipCost > 0).map((g) => ({ quantity: 1, price_data: { currency: "usd", unit_amount: g.shipCost, product_data: { name: `${g.method.label} delivery · ${g.seller}` } } })),
    ...(totals.tax > 0 ? [{ quantity: 1, price_data: { currency: "usd", unit_amount: totals.tax, product_data: { name: "Estimated sales tax (8%)" } } }] : []),
  ];

  try {
    const session = await stripeRequest<StripeCheckoutSession>(
      "POST",
      "/checkout/sessions",
      {
        mode: "payment",
        line_items: lineItems,
        customer_email: input.address.email.trim(),
        success_url: `${origin}/order-success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/checkout/payment`,
        metadata: { sellers: totals.groups.map((g) => g.storeId).join(",").slice(0, 500), packages: String(totals.groups.length) },
      },
      `checkout-${input.attemptId}`.slice(0, 255),
    );
    if (!session.url) throw new StripeError("No checkout URL", "stripe_error", 502);
    return { ok: true, url: session.url };
  } catch (e) {
    const code = e instanceof StripeError ? e.code : "stripe_error";
    return { ok: false, code, title: "Payments are temporarily unavailable", message: "We couldn’t reach our payment provider, Stripe. You haven’t been charged — try again in a moment." };
  }
}

/**
 * Place an order from the signed-in customer's cart (database checkout, CLAUDE.md §12.6).
 * For card payments it then creates the Stripe PaymentIntent; `clientSecret` is null when Stripe
 * isn't configured or couldn't be reached — the order stays with a pending payment either way.
 */
export async function placeOrder(
  cartId: string,
  checkoutInput: PlaceOrderInput,
): Promise<ActionResult<PlacedOrder & { clientSecret: string | null }>> {
  return runAction(async () => {
    const customerId = await getCustomerUserId();
    const placed = await placeOrderForCustomer(customerId, cartId, checkoutInput);
    let clientSecret: string | null = null;
    if (placed.paymentMethod === "card" && isStripeConfigured()) {
      try {
        clientSecret = await createPaymentIntent(placed.paymentId);
      } catch (error) {
        console.error("PaymentIntent creation failed for order", placed.orderId, error);
      }
    }
    revalidatePath("/cart");
    revalidatePath("/account/orders");
    return { ...placed, clientSecret };
  });
}
