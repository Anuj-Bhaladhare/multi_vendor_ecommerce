import "server-only";

import { ActionError } from "@/lib/action";
import { db } from "@/lib/db";
import { toCents } from "@/lib/money";

import { stripeRequest } from "./stripe";

interface StripePaymentIntent {
  id: string;
  client_secret: string | null;
  status: string;
}

/**
 * Create (or reuse) the Stripe PaymentIntent for a card payment row and return its client secret.
 * Runs after the checkout transaction commits; idempotent on the payment id at Stripe and in our DB.
 */
export async function createPaymentIntent(paymentId: string): Promise<string | null> {
  const payment = await db.payment.findUnique({
    where: { id: paymentId },
    select: { id: true, orderId: true, provider: true, amount: true, currency: true, status: true, stripePaymentIntentId: true },
  });
  if (!payment || payment.provider !== "stripe") throw new ActionError("payment_not_found", "That payment couldn't be found.");
  if (payment.status === "succeeded") return null;

  if (payment.stripePaymentIntentId) {
    const existing = await stripeRequest<StripePaymentIntent>("GET", `/payment_intents/${payment.stripePaymentIntentId}`);
    return existing.client_secret;
  }

  const intent = await stripeRequest<StripePaymentIntent>(
    "POST",
    "/payment_intents",
    {
      amount: toCents(payment.amount),
      currency: payment.currency.toLowerCase(),
      automatic_payment_methods: { enabled: true },
      metadata: { order_id: payment.orderId, payment_id: payment.id },
    },
    `pi-${payment.id}`,
  );
  await db.payment.update({ where: { id: payment.id }, data: { stripePaymentIntentId: intent.id } });
  return intent.client_secret;
}
