/**
 * Integration tests for the transactional actions (CLAUDE.md §12.6), against a real Postgres.
 *
 *   TEST_DATABASE_URL=postgresql://…/multi_vendor_ecommerce_test npm run test:db
 *
 * The database must be migrated and seeded with demo data (SEED_DEMO=1 npm run db:seed). The tests write
 * orders, products and payouts, so the URL must point at a disposable database (name ending in _test or
 * _shadow). Session-bound wrappers (`"use server"` actions) need request cookies, so the tests call the
 * core functions they delegate to, with explicit actor ids.
 */
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("Set TEST_DATABASE_URL to a disposable, migrated and seeded database.");
const dbName = new URL(url).pathname.replace(/^\//, "");
if (!/(_test|_shadow)$/.test(dbName)) throw new Error(`Refusing to run against "${dbName}": the name must end in _test or _shadow.`);
process.env.DATABASE_URL = url;

type Mods = {
  db: typeof import("@/lib/db");
  place: typeof import("@/features/checkout/place-order");
  status: typeof import("@/features/orders/status");
  products: typeof import("@/features/products/mutations");
  withdrawal: typeof import("@/features/finance/withdrawal");
  webhook: typeof import("@/features/finance/stripe-webhook");
  signature: typeof import("@/features/finance/stripe-signature");
  permissions: typeof import("@/lib/auth/permissions");
  action: typeof import("@/lib/action");
};
let m: Mods;
let db: Mods["db"]["db"];

const ids = {} as {
  maya: string; priya: string; admin: string;
  pixel: string; marlow: string; atelier: string; essentials: string;
  pixelOwner: string; marlowOwner: string; atelierOwner: string;
  kindle: string; tote: string; toteTan: string; earrings: string; switchOled: string; iphone: string; iphoneNatural: string;
  ups: string;
};

async function rejectsWith(fn: () => Promise<unknown>, code: string) {
  await assert.rejects(fn, (e: unknown) => {
    const actual = e instanceof m.action.ActionError ? e.code : e instanceof Error && e.name === "ZodError" ? "invalid_input" : String(e);
    assert.equal(actual, code);
    return true;
  });
}

async function cartFor(userId: string, lines: { productId: string; variantId?: string; quantity: number }[]): Promise<string> {
  const existing = await db.cart.findFirst({ where: { userId, status: "active" }, select: { id: true } });
  const cartId = existing?.id ?? (await db.cart.create({ data: { userId }, select: { id: true } })).id;
  await db.cartItem.deleteMany({ where: { cartId } });
  for (const l of lines) await db.cartItem.create({ data: { cartId, productId: l.productId, variantId: l.variantId ?? null, quantity: l.quantity } });
  return cartId;
}

const checkout = (overrides: Record<string, unknown> = {}) => ({
  email: "maya.chen@example.com",
  phone: "+1 555 0142",
  shippingAddress: { contactName: "Maya Chen", phoneCountryCode: "+1", phone: "5550142", line1: "214 Atlantic Ave", city: "Brooklyn", region: "NY", postalCode: "11201", countryIso2: "us" },
  paymentMethod: "card",
  termsAccepted: true,
  ...overrides,
});

const storeLedger = async (subOrderId: string) =>
  (await db.ledgerEntry.findMany({ where: { subOrderId, account: "store" }, select: { amount: true, status: true, entryType: true } }));

before(async () => {
  m = {
    db: await import("@/lib/db"),
    place: await import("@/features/checkout/place-order"),
    status: await import("@/features/orders/status"),
    products: await import("@/features/products/mutations"),
    withdrawal: await import("@/features/finance/withdrawal"),
    webhook: await import("@/features/finance/stripe-webhook"),
    signature: await import("@/features/finance/stripe-signature"),
    permissions: await import("@/lib/auth/permissions"),
    action: await import("@/lib/action"),
  };
  db = m.db.db;

  const user = async (email: string) => (await db.user.findUniqueOrThrow({ where: { email }, select: { id: true } })).id;
  const store = async (slug: string) => db.store.findUniqueOrThrow({ where: { slug }, select: { id: true, ownerUserId: true } });
  const product = async (slug: string) => (await db.product.findFirstOrThrow({ where: { slug }, select: { id: true } })).id;
  const seeded = await db.store.findUnique({ where: { slug: "pixel-harbor" } });
  if (!seeded) throw new Error("Demo data missing: run SEED_DEMO=1 npm run db:seed against the test database first.");

  ids.maya = await user("maya.chen@example.com");
  ids.priya = await user("priya.nair@example.com");
  ids.admin = (await db.userRole.findFirstOrThrow({ where: { role: { key: "master_admin" } }, select: { userId: true } })).userId;
  for (const [key, slug] of [["pixel", "pixel-harbor"], ["marlow", "marlow-and-finch"], ["atelier", "atelier-nomad"], ["essentials", "stoa-essentials"]] as const) {
    const s = await store(slug);
    ids[key] = s.id;
    if (key !== "essentials") ids[`${key}Owner`] = s.ownerUserId;
  }
  ids.kindle = await product("kindle-paperwhite-16");
  ids.tote = await product("heritage-leather-tote");
  ids.toteTan = (await db.productVariant.findFirstOrThrow({ where: { productId: ids.tote, label: "Tan" } })).id;
  ids.earrings = await product("gold-vermeil-hoop-earrings");
  ids.switchOled = await product("nintendo-switch-oled");
  ids.iphone = await product("iphone-15-pro-256");
  ids.iphoneNatural = (await db.productVariant.findFirstOrThrow({ where: { productId: ids.iphone, label: "Natural Titanium" } })).id;
  ids.ups = (await db.carrier.findFirstOrThrow({ where: { name: "UPS" } })).id;
});

after(async () => {
  await db?.$disconnect();
});

describe("stripe signature", () => {
  test("accepts a valid signature and rejects tampering, old timestamps and wrong secrets", () => {
    const { signStripePayload, verifyStripeSignature } = m.signature;
    const body = '{"id":"evt_1"}';
    const header = signStripePayload(body, "whsec_test");
    assert.equal(verifyStripeSignature(body, header, "whsec_test"), true);
    assert.equal(verifyStripeSignature(body + " ", header, "whsec_test"), false);
    assert.equal(verifyStripeSignature(body, header, "whsec_other"), false);
    assert.equal(verifyStripeSignature(body, signStripePayload(body, "whsec_test", Math.floor(Date.now() / 1000) - 3600), "whsec_test"), false);
    assert.equal(verifyStripeSignature(body, null, "whsec_test"), false);
    assert.equal(verifyStripeSignature(body, "t=1,v1=zz", "whsec_test"), false);
  });
});

describe("permissions", () => {
  test("vendor_staff can't withdraw; vendor_owner can", async () => {
    const staff = await m.permissions.permissionsForRoles(["vendor_staff"]);
    const owner = await m.permissions.permissionsForRoles(["vendor_owner"]);
    assert.equal(staff.has("payouts.withdraw"), false);
    assert.equal(owner.has("payouts.withdraw"), true);
    assert.equal(staff.has("orders.update_status"), true);
  });
});

let cardOrder: Awaited<ReturnType<Mods["place"]["placeOrderForCustomer"]>>;

describe("placeOrder", () => {
  test("splits a cart across 3 sellers with coupon, product discount, shipping and tax", async () => {
    const before = {
      kindle: (await db.product.findUniqueOrThrow({ where: { id: ids.kindle } })).stockQty,
      tan: (await db.productVariant.findUniqueOrThrow({ where: { id: ids.toteTan } })).stockQty,
      coupon: (await db.coupon.findFirstOrThrow({ where: { code: "PIXEL10" } })).usageCount,
    };
    const cartId = await cartFor(ids.maya, [
      { productId: ids.kindle, quantity: 1 },
      { productId: ids.tote, variantId: ids.toteTan, quantity: 1 },
      { productId: ids.earrings, quantity: 1 },
    ]);
    cardOrder = await m.place.placeOrderForCustomer(ids.maya, cartId, checkout({ couponCodes: ["pixel10"] }));

    // Pixel: 149 − 14.90 coupon = 134.10, tax 10.73 → 144.83 · Marlow: 185, tax 14.80 → 199.80 · Atelier: 48 + 4.99 ship, tax 3.84 → 56.83
    assert.equal(cardOrder.grandTotal, "401.46");
    assert.deepEqual(cardOrder.subOrders.map((s) => [s.partNo, s.total]).sort(), [[1, "144.83"], [2, "199.80"], [3, "56.83"]].sort());
    const order = await db.order.findUniqueOrThrow({ where: { id: cardOrder.orderId }, include: { subOrders: true, addresses: true } });
    assert.equal(order.isMultiSeller, true);
    assert.equal(order.paymentStatus, "pending");
    assert.equal(order.couponDiscountTotal.toFixed(2), "14.90");
    assert.equal(order.shippingTotal.toFixed(2), "4.99");
    assert.equal(order.addresses.length, 1);
    assert.equal(order.addresses[0].countryIso2, "US");

    for (const sub of order.subOrders) {
      const ledger = await storeLedger(sub.id);
      assert.ok(ledger.every((e) => e.status === "on_hold"));
      assert.equal(ledger.reduce((s, e) => s.plus(e.amount), sub.total.mul(0)).toFixed(2), sub.sellerNetAmount.toFixed(2));
      assert.equal(sub.commissionRate.toFixed(2), "10.00");
    }
    assert.equal((await db.product.findUniqueOrThrow({ where: { id: ids.kindle } })).stockQty, before.kindle - 1);
    assert.equal((await db.productVariant.findUniqueOrThrow({ where: { id: ids.toteTan } })).stockQty, before.tan - 1);
    assert.equal(await db.stockMovement.count({ where: { subOrderId: { in: order.subOrders.map((s) => s.id) }, reason: "order_placed" } }), 3);
    assert.equal((await db.coupon.findFirstOrThrow({ where: { code: "PIXEL10" } })).usageCount, before.coupon + 1);
    assert.equal(await db.payment.count({ where: { orderId: order.id, status: "processing" } }), 1);
    assert.equal(await db.cartItem.count({ where: { cartId } }), 0);
    assert.equal(await db.subOrderStatusHistory.count({ where: { subOrderId: { in: order.subOrders.map((s) => s.id) } } }), 3);
  });

  test("a second submit of the same cart places nothing", async () => {
    const cart = await db.cart.findFirstOrThrow({ where: { userId: ids.maya, status: "active" } });
    await rejectsWith(() => m.place.placeOrderForCustomer(ids.maya, cart.id, checkout()), "cart_empty");
  });

  test("rejects a coupon past its per-customer limit, without writing", async () => {
    const orders = await db.order.count();
    const cartId = await cartFor(ids.maya, [{ productId: ids.kindle, quantity: 1 }]);
    await rejectsWith(() => m.place.placeOrderForCustomer(ids.maya, cartId, checkout({ couponCodes: ["PIXEL10"] })), "invalid_coupon");
    assert.equal(await db.order.count(), orders);
    assert.equal(await db.cartItem.count({ where: { cartId } }), 1);
  });

  test("rejects out-of-stock lines, COD over the limit, and bad input", async () => {
    await db.product.update({ where: { id: ids.switchOled }, data: { stockQty: 1 } });
    const cartId = await cartFor(ids.maya, [{ productId: ids.switchOled, quantity: 2 }]);
    await rejectsWith(() => m.place.placeOrderForCustomer(ids.maya, cartId, checkout()), "cart_changed");

    await cartFor(ids.maya, [{ productId: ids.iphone, variantId: ids.iphoneNatural, quantity: 1 }]);
    await rejectsWith(() => m.place.placeOrderForCustomer(ids.maya, cartId, checkout({ paymentMethod: "cod" })), "cod_limit");
    await rejectsWith(() => m.place.placeOrderForCustomer(ids.maya, cartId, checkout({ termsAccepted: false })), "invalid_input");
    await rejectsWith(() => m.place.placeOrderForCustomer(ids.priya, cartId, checkout()), "cart_not_found");
  });

  test("two customers racing for the last unit: exactly one order", async () => {
    await db.product.update({ where: { id: ids.switchOled }, data: { stockQty: 1 } });
    const mayaCart = await cartFor(ids.maya, [{ productId: ids.switchOled, quantity: 1 }]);
    const priyaCart = await cartFor(ids.priya, [{ productId: ids.switchOled, quantity: 1 }]);
    const results = await Promise.allSettled([
      m.place.placeOrderForCustomer(ids.maya, mayaCart, checkout()),
      m.place.placeOrderForCustomer(ids.priya, priyaCart, checkout({ email: "priya.nair@example.com" })),
    ]);
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    const failed = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
    assert.equal((failed.reason as { code?: string }).code, "cart_changed");
    assert.equal((await db.product.findUniqueOrThrow({ where: { id: ids.switchOled } })).stockQty, 0);
  });
});

describe("changeSubOrderStatus", () => {
  const sub = (storeId: string) => db.subOrder.findFirstOrThrow({ where: { orderId: cardOrder.orderId, storeId } });

  test("walks a sub-order through to delivered, with history, shipment, notifications and audit", async () => {
    const marlow = await sub(ids.marlow);
    const actor = { userId: ids.marlowOwner, storeId: ids.marlow };
    await rejectsWith(() => m.status.changeSubOrderStatusForStore(actor, marlow.id, { to: "shipped" }), "invalid_transition");
    await rejectsWith(() => m.status.changeSubOrderStatusForStore({ userId: ids.pixelOwner, storeId: ids.pixel }, marlow.id, { to: "confirmed" }), "sub_order_not_found");

    await m.status.changeSubOrderStatusForStore(actor, marlow.id, { to: "confirmed" });
    await m.status.changeSubOrderStatusForStore(actor, marlow.id, { to: "processing" });
    await m.status.changeSubOrderStatusForStore(actor, marlow.id, { to: "shipped", shipment: { carrierId: ids.ups, trackingNumber: "1ZTEST000001" } });
    await m.status.changeSubOrderStatusForStore(actor, marlow.id, { to: "out_for_delivery" });
    const done = await m.status.changeSubOrderStatusForStore(actor, marlow.id, { to: "delivered", note: "Left with doorman" });
    assert.deepEqual(done, { subOrderId: marlow.id, from: "out_for_delivery", to: "delivered" });

    const after = await db.subOrder.findUniqueOrThrow({ where: { id: marlow.id }, include: { statusHistory: true, shipments: { include: { events: true } } } });
    assert.ok(after.deliveredAt);
    assert.equal(after.statusHistory.length, 6);
    assert.equal(after.shipments[0].status, "delivered");
    assert.equal(after.shipments[0].events.length, 3);
    assert.equal(await db.notification.count({ where: { userId: ids.maya, type: "order.status_changed", data: { path: ["subOrderId"], equals: marlow.id } } }), 5);
    assert.equal(await db.auditLog.count({ where: { entityType: "sub_order", entityId: marlow.id, action: "order.status_change" } }), 5);
    await rejectsWith(() => m.status.changeSubOrderStatusForStore(actor, marlow.id, { to: "cancelled", cancelReason: "Too late" }), "invalid_transition");
  });

  test("cancel restocks, cancels items and reverses held ledger entries", async () => {
    const atelier = await sub(ids.atelier);
    const actor = { userId: ids.atelierOwner, storeId: ids.atelier };
    const stock = (await db.product.findUniqueOrThrow({ where: { id: ids.earrings } })).stockQty;
    await rejectsWith(() => m.status.changeSubOrderStatusForStore(actor, atelier.id, { to: "cancelled" }), "invalid_input");
    await m.status.changeSubOrderStatusForStore(actor, atelier.id, { to: "cancelled", cancelReason: "Out of gift boxes" });

    assert.equal((await db.product.findUniqueOrThrow({ where: { id: ids.earrings } })).stockQty, stock + 1);
    assert.equal(await db.stockMovement.count({ where: { subOrderId: atelier.id, reason: "order_cancelled" } }), 1);
    assert.equal(await db.orderItem.count({ where: { subOrderId: atelier.id, status: "cancelled" } }), 1);
    assert.ok((await storeLedger(atelier.id)).every((e) => e.status === "reversed"));
    const cancelled = await db.subOrder.findUniqueOrThrow({ where: { id: atelier.id } });
    assert.equal(cancelled.cancelledBy, ids.atelierOwner);
  });

  test("COD is marked paid when its last package is delivered", async () => {
    const cartId = await cartFor(ids.priya, [{ productId: ids.earrings, quantity: 2 }]);
    const cod = await m.place.placeOrderForCustomer(ids.priya, cartId, checkout({ email: "priya.nair@example.com", paymentMethod: "cod", codChangeFor: "120" }));
    assert.equal((await db.order.findUniqueOrThrow({ where: { id: cod.orderId } })).paymentStatus, "cod_pending");
    const actor = { userId: ids.atelierOwner, storeId: ids.atelier };
    for (const to of ["confirmed", "processing", "shipped", "delivered"] as const) {
      await m.status.changeSubOrderStatusForStore(actor, cod.subOrders[0].id, { to });
    }
    assert.equal((await db.order.findUniqueOrThrow({ where: { id: cod.orderId } })).paymentStatus, "paid");
    assert.equal((await db.payment.findFirstOrThrow({ where: { orderId: cod.orderId } })).status, "succeeded");
  });
});

describe("stripe webhooks", () => {
  const piEvent = (type: string, extra: Record<string, unknown> = {}) => ({
    id: `evt_${Math.random()}`,
    type,
    data: { object: { id: "pi_test_card_order", amount: 40146, amount_received: 40146, metadata: { payment_id: cardOrder.paymentId, order_id: cardOrder.orderId }, ...extra } },
  });

  test("payment_intent.succeeded links the intent and marks the order paid, idempotently", async () => {
    assert.deepEqual(await m.webhook.handleStripeEvent(piEvent("payment_intent.succeeded")), { handled: true });
    assert.deepEqual(await m.webhook.handleStripeEvent(piEvent("payment_intent.succeeded")), { handled: true, note: "already succeeded" });
    assert.deepEqual(await m.webhook.handleStripeEvent(piEvent("payment_intent.payment_failed")), { handled: true, note: "already succeeded" });
    const payment = await db.payment.findUniqueOrThrow({ where: { id: cardOrder.paymentId }, include: { order: true } });
    assert.equal(payment.stripePaymentIntentId, "pi_test_card_order");
    assert.equal(payment.status, "succeeded");
    assert.equal(payment.order.paymentStatus, "paid");
    assert.deepEqual(await m.webhook.handleStripeEvent({ id: "evt_x", type: "customer.created", data: { object: {} } }), { handled: false, note: "ignored customer.created" });
  });

  test("charge.refunded records the refund and its ledger entry once", async () => {
    const pixel = await db.subOrder.findFirstOrThrow({ where: { orderId: cardOrder.orderId, storeId: ids.pixel } });
    const event = {
      id: "evt_refund",
      type: "charge.refunded",
      data: { object: { id: "ch_test", payment_intent: "pi_test_card_order", amount: 40146, amount_refunded: 1000, refunds: { data: [{ id: "re_test_1", amount: 1000, status: "succeeded", reason: "requested_by_customer", metadata: { sub_order_id: pixel.id } }] } } },
    };
    await m.webhook.handleStripeEvent(event);
    await m.webhook.handleStripeEvent(event);
    const refund = await db.refund.findUniqueOrThrow({ where: { stripeRefundId: "re_test_1" } });
    assert.equal(refund.amount.toFixed(2), "10.00");
    assert.equal(refund.borneBy, "seller");
    const entries = await db.ledgerEntry.findMany({ where: { subOrderId: pixel.id, entryType: "refund" } });
    assert.deepEqual(entries.map((e) => [e.amount.toFixed(2), e.status]), [["-10.00", "on_hold"]]);
    assert.equal((await db.order.findUniqueOrThrow({ where: { id: cardOrder.orderId } })).paymentStatus, "partially_refunded");
  });
});

describe("requestWithdrawal + payout webhooks", () => {
  const available = async (storeId: string) =>
    (await db.ledgerEntry.aggregate({ where: { storeId, account: "store", status: "available" }, _sum: { amount: true } }))._sum.amount?.toFixed(2) ?? "0.00";
  const withdrawn = async (storeId: string) =>
    ((await db.ledgerEntry.aggregate({ where: { storeId, account: "store", entryType: "payout" }, _sum: { amount: true } }))._sum.amount?.neg().toFixed(2) ?? "0.00");
  const actor = () => ({ userId: ids.atelierOwner, storeId: ids.atelier });

  test("needs a payout account and an available balance", async () => {
    await rejectsWith(() => m.withdrawal.requestWithdrawalForStore(actor()), "payouts_not_ready");
    await db.storePayoutAccount.create({
      data: { storeId: ids.atelier, stripeAccountId: "acct_test_atelier", chargesEnabled: true, payoutsEnabled: true, detailsSubmitted: true, payoutSchedule: "manual" },
    });
    await db.storePayoutAccount.create({
      data: { storeId: ids.pixel, stripeAccountId: "acct_test_pixel", chargesEnabled: true, payoutsEnabled: true, detailsSubmitted: true, payoutSchedule: "manual" },
    });
    await rejectsWith(() => m.withdrawal.requestWithdrawalForStore({ userId: ids.pixelOwner, storeId: ids.pixel }), "nothing_to_withdraw");
  });

  test("sweeps the available balance; a failed payout returns it; a paid one keeps it", async () => {
    const balance = await available(ids.atelier);
    assert.notEqual(balance, "0.00");
    const first = await m.withdrawal.requestWithdrawalForStore(actor());
    assert.equal(first.amount, balance);
    assert.equal(await available(ids.atelier), "0.00");
    assert.equal(await withdrawn(ids.atelier), balance);
    await rejectsWith(() => m.withdrawal.requestWithdrawalForStore(actor()), "payout_in_progress");

    const failed = { id: "evt_pf", type: "payout.failed", data: { object: { id: "po_test_1", failure_message: "Account closed", metadata: { payout_id: first.payoutId } } } };
    assert.deepEqual(await m.webhook.handleStripeEvent(failed), { handled: true });
    assert.deepEqual(await m.webhook.handleStripeEvent(failed), { handled: true, note: "already failed" });
    assert.equal(await available(ids.atelier), balance);
    assert.equal(await withdrawn(ids.atelier), "0.00");
    assert.equal((await db.payout.findUniqueOrThrow({ where: { id: first.payoutId } })).stripePayoutId, "po_test_1");

    const second = await m.withdrawal.requestWithdrawalForStore(actor());
    const paid = { id: "evt_pp", type: "payout.paid", data: { object: { id: "po_test_2", arrival_date: Math.floor(Date.now() / 1000), metadata: { payout_id: second.payoutId } } } };
    await m.webhook.handleStripeEvent(paid);
    assert.deepEqual(await m.webhook.handleStripeEvent(paid), { handled: true, note: "already paid" });
    const payout = await db.payout.findUniqueOrThrow({ where: { id: second.payoutId } });
    assert.equal(payout.status, "paid");
    assert.ok(payout.arrivalOn);
    assert.equal(await withdrawn(ids.atelier), balance);
    assert.equal(await db.notification.count({ where: { userId: ids.atelierOwner, type: { in: ["payout.paid", "payout.failed"] } } }), 2);
  });
});

describe("products and approvals", () => {
  let thumb: string;
  let image: string;
  const input = (overrides: Record<string, unknown> = {}) => ({
    name: "Pixel Charging Dock",
    description: "A weighted aluminium dock that charges a phone and earbuds at once.",
    categoryId: "",
    productType: "physical",
    sku: "PX-DOCK",
    unitPrice: "79.00",
    stockQty: 30,
    shippingCost: "0",
    thumbnailFileId: thumb,
    imageFileIds: [image],
    tags: ["Charging", "dock"],
    specifications: [{ key: "Material", value: "Aluminium" }],
    variants: [
      { sku: "PX-DOCK-SLV", label: "Silver", options: { Color: "Silver" }, price: "79.00", stockQty: 20 },
      { sku: "PX-DOCK-BLK", label: "Black", options: { Color: "Black" }, price: "79.00", stockQty: 10 },
    ],
    ...overrides,
  });
  let categoryId: string;
  let productId: string;

  before(async () => {
    categoryId = (await db.category.findUniqueOrThrow({ where: { slug: "electronics" } })).id;
    const files = await db.file.findMany({ where: { storeId: ids.pixel }, orderBy: { storageKey: "asc" }, take: 2, select: { id: true } });
    [thumb, image] = files.map((f) => f.id);
  });

  test("a seller's new product waits for approval; approving publishes it", async () => {
    const actor = { userId: ids.pixelOwner, storeId: ids.pixel };
    const created = await m.products.createProductForStore(actor, input({ categoryId }));
    productId = created.productId;
    assert.equal(created.approvalStatus, "pending");
    assert.ok(created.requestId);
    const product = await db.product.findUniqueOrThrow({ where: { id: productId }, include: { variants: true, tags: true, images: true } });
    assert.equal(product.slug, "pixel-charging-dock");
    assert.equal(product.variants.length, 2);
    assert.equal(product.tags.length, 2);
    assert.equal(product.stockQty, 30);
    await rejectsWith(() => m.products.createProductForStore(actor, input({ categoryId })), "duplicate_sku");

    const decision = await m.products.approveProductRequest(ids.admin, created.requestId!);
    assert.equal(decision.status, "approved");
    const live = await db.product.findUniqueOrThrow({ where: { id: productId } });
    assert.equal(live.approvalStatus, "approved");
    assert.ok(live.publishedAt);
    assert.equal(await db.notification.count({ where: { userId: ids.pixelOwner, type: "product.approved" } }), 1);
    assert.equal(await db.auditLog.count({ where: { action: "product.approve", entityId: created.requestId! } }), 1);
    await rejectsWith(() => m.products.approveProductRequest(ids.admin, created.requestId!), "already_decided");
  });

  test("editing a live product queues an update request; the product changes only on approval", async () => {
    const actor = { userId: ids.pixelOwner, storeId: ids.pixel };
    const first = await m.products.updateProductForStore(actor, productId, input({ categoryId, name: "Pixel Charging Dock 2" }));
    const second = await m.products.updateProductForStore(actor, productId, input({ categoryId, name: "Pixel Charging Dock Pro", variants: [{ sku: "PX-DOCK-SLV", label: "Silver", options: { Color: "Silver" }, price: "89.00", stockQty: 5 }] }));
    assert.equal(first.applied, false);
    assert.equal(second.requestId, first.requestId);
    assert.equal((await db.product.findUniqueOrThrow({ where: { id: productId } })).name, "Pixel Charging Dock");

    await rejectsWith(() => m.products.denyProductRequest(ids.admin, second.requestId!, { reason: "other" }), "invalid_input");
    await m.products.approveProductRequest(ids.admin, second.requestId!);
    const updated = await db.product.findUniqueOrThrow({ where: { id: productId }, include: { variants: { where: { deletedAt: null } } } });
    assert.equal(updated.name, "Pixel Charging Dock Pro");
    assert.deepEqual(updated.variants.map((v) => [v.sku, v.price.toFixed(2)]), [["PX-DOCK-SLV", "89.00"]]);
    const black = await db.productVariant.findFirst({ where: { productId, sku: "PX-DOCK-BLK", deletedAt: { not: null } } });
    assert.ok(black, "removed variant is soft-deleted");
  });

  test("a denied update leaves the live product unchanged and tells the seller why", async () => {
    const actor = { userId: ids.pixelOwner, storeId: ids.pixel };
    const request = await m.products.updateProductForStore(actor, productId, input({ categoryId, name: "Cheap Dock", unitPrice: "1.00" }));
    await m.products.denyProductRequest(ids.admin, request.requestId!, { reason: "pricing", note: "Price looks like a typo." });
    assert.equal((await db.product.findUniqueOrThrow({ where: { id: productId } })).name, "Pixel Charging Dock Pro");
    const note = await db.notification.findFirstOrThrow({ where: { userId: ids.pixelOwner, type: "product.denied" } });
    assert.match(note.body ?? "", /Price looks like a typo/);
  });

  test("in-house products go live immediately; files from another store are refused", async () => {
    const essentialsFile = await db.file.create({
      data: { storeId: ids.essentials, uploadedBy: ids.admin, purpose: "product_thumbnail", storageKey: `test/essentials-${Date.now()}.jpg`, originalName: "t.jpg", mimeType: "image/jpeg", sizeBytes: BigInt(1), checksumSha256: "0".repeat(64), visibility: "public", scanStatus: "clean" },
    });
    const actor = { userId: ids.admin, storeId: ids.essentials };
    const created = await m.products.createProductForStore(actor, input({ categoryId, sku: "ESS-DOCK", thumbnailFileId: essentialsFile.id, imageFileIds: [], variants: [] }));
    assert.equal(created.approvalStatus, "approved");
    assert.equal(created.requestId, null);
    await rejectsWith(() => m.products.createProductForStore(actor, input({ categoryId, sku: "ESS-DOCK-2", variants: [] })), "invalid_file");
  });
});
