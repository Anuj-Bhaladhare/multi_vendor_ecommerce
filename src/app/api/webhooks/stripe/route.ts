import { handleStripeEvent, type StripeEvent } from "@/features/finance/stripe-webhook";
import { verifyStripeSignature } from "@/features/finance/stripe-signature";

/** Stripe webhook endpoint. Verifies the signature on the raw body, then applies the event idempotently. */
export async function POST(request: Request): Promise<Response> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: "Stripe webhooks aren't configured." }, { status: 503 });

  const body = await request.text();
  if (!verifyStripeSignature(body, request.headers.get("stripe-signature"), secret)) {
    return Response.json({ error: "Invalid signature." }, { status: 400 });
  }

  let event: StripeEvent;
  try {
    event = JSON.parse(body) as StripeEvent;
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }

  try {
    const outcome = await handleStripeEvent(event);
    return Response.json({ received: true, ...outcome });
  } catch (error) {
    // Non-2xx makes Stripe retry; handlers are idempotent.
    console.error(`Stripe webhook ${event.type} (${event.id}) failed`, error);
    return Response.json({ error: "Webhook handler failed." }, { status: 500 });
  }
}
