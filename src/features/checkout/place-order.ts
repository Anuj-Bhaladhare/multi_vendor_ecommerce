import "server-only";

import { randomInt } from "node:crypto";

import { z } from "zod";

import { Prisma } from "@/generated/prisma/client";
import type { CostBearer } from "@/generated/prisma/enums";
import { ActionError } from "@/lib/action";
import type { Tx } from "@/lib/db";
import { postLedgerEntries, type LedgerEntryInput } from "@/lib/ledger";
import { dec, percentOf, sumMoney, ZERO, type Money } from "@/lib/money";
import { getNumberSetting } from "@/lib/settings";
import { serializable } from "@/lib/tx";

import { placeOrderInputSchema, type InlineAddressInput, type PlaceOrderParsed } from "./schema";

// Checkout (CLAUDE.md §12.6, doc §23): one SERIALIZABLE transaction that turns the selected cart items
// into an order split per seller. Every price, discount, fee and tax is recomputed from the database.

const DEFAULT_SHIPPING_CODE = "stoa_standard";
const TIME_ZONE = "America/New_York";

export interface PlacedSubOrder {
  id: string;
  storeId: string;
  partNo: number;
  total: string;
}

export interface PlacedOrder {
  orderId: string;
  orderNumber: string;
  grandTotal: string;
  paymentId: string;
  paymentMethod: "card" | "cod";
  subOrders: PlacedSubOrder[];
}

interface PricedLine {
  productId: string;
  variantId: string | null;
  productName: string;
  variantLabel: string | null;
  sku: string;
  thumbnailFileId: string;
  quantity: number;
  unitPrice: Money;
  discountAmount: Money;
  lineTotal: Money;
  isDigital: boolean;
}

interface CouponRow {
  id: string;
  code: string;
  storeId: string | null;
  couponType: "discount_on_purchase" | "free_delivery" | "first_order";
  customerId: string | null;
  limitPerUser: number;
  discountType: "amount" | "percentage" | null;
  discountValue: Money | null;
  maxDiscount: Money | null;
  minPurchase: Money;
  discountBearer: CostBearer;
}

/** Today's date in the marketplace time zone, as a UTC-midnight Date (matches `@db.Date`). */
function todayDate(now = new Date()): Date {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
  return new Date(`${ymd}T00:00:00Z`);
}

async function resolveAddress(
  tx: Tx,
  customerId: string,
  address: PlaceOrderParsed["shippingAddress"],
): Promise<InlineAddressInput & { sourceAddressId: string | null }> {
  if ("addressId" in address) {
    const saved = await tx.address.findFirst({ where: { id: address.addressId, userId: customerId } });
    if (!saved) throw new ActionError("address_not_found", "That address isn't in your address book.");
    return {
      sourceAddressId: saved.id,
      contactName: saved.contactName,
      phoneCountryCode: saved.phoneCountryCode,
      phone: saved.phone,
      addressType: saved.addressType,
      line1: saved.line1,
      line2: saved.line2 ?? undefined,
      city: saved.city,
      region: saved.region,
      postalCode: saved.postalCode,
      countryIso2: saved.countryIso2,
    };
  }
  return { ...address, sourceAddressId: null };
}

function orderAddressData(orderId: string, kind: "shipping" | "billing", a: InlineAddressInput & { sourceAddressId: string | null }) {
  return {
    orderId,
    kind,
    sourceAddressId: a.sourceAddressId,
    contactName: a.contactName,
    phoneCountryCode: a.phoneCountryCode,
    phone: a.phone,
    email: a.email ?? null,
    addressType: a.addressType,
    line1: a.line1,
    line2: a.line2 ?? null,
    city: a.city,
    region: a.region ?? null,
    postalCode: a.postalCode,
    countryIso2: a.countryIso2,
  } satisfies Prisma.OrderAddressCreateManyInput;
}

/**
 * Place an order for a signed-in customer from the selected items of their active cart.
 * The caller resolves `customerId` from the session. Creates no Stripe objects (see createPaymentIntent).
 */
export async function placeOrderForCustomer(customerId: string, cartId: string, rawInput: unknown): Promise<PlacedOrder> {
  const id = z.uuid().parse(cartId);
  const input = placeOrderInputSchema.parse(rawInput);
  return serializable((tx) => placeOrderTx(tx, customerId, id, input));
}

async function placeOrderTx(tx: Tx, customerId: string, cartId: string, input: PlaceOrderParsed): Promise<PlacedOrder> {
  const now = new Date();

  // 1. Lock the cart, then the products and variants it references (in id order to avoid deadlocks).
  const cart = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM carts WHERE id = ${cartId}::uuid AND user_id = ${customerId}::uuid AND status = 'active' FOR UPDATE`;
  if (cart.length === 0) throw new ActionError("cart_not_found", "Your cart couldn't be found. Refresh and try again.");

  const items = await tx.cartItem.findMany({
    where: { cartId, isSelected: true },
    select: { id: true, productId: true, variantId: true, quantity: true },
    orderBy: { createdAt: "asc" },
  });
  if (items.length === 0) throw new ActionError("cart_empty", "Your cart has no selected items.");

  const productIds = [...new Set(items.map((i) => i.productId))].sort();
  const variantIds = [...new Set(items.flatMap((i) => (i.variantId ? [i.variantId] : [])))].sort();
  await tx.$queryRaw`SELECT id FROM products WHERE id = ANY(${productIds}::uuid[]) ORDER BY id FOR UPDATE`;
  if (variantIds.length) {
    await tx.$queryRaw`SELECT id FROM product_variants WHERE id = ANY(${variantIds}::uuid[]) ORDER BY id FOR UPDATE`;
  }

  const [products, variants] = await Promise.all([
    tx.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true, storeId: true, name: true, sku: true, productType: true, unitPrice: true, discountType: true,
        discountValue: true, stockQty: true, minOrderQty: true, isActive: true, approvalStatus: true, thumbnailFileId: true,
        store: { select: { id: true, name: true, status: true, isOnVacation: true, commissionRate: true, deletedAt: true } },
      },
    }),
    tx.productVariant.findMany({
      where: { id: { in: variantIds } },
      select: { id: true, productId: true, label: true, sku: true, price: true, stockQty: true, isActive: true },
    }),
  ]);
  const productById = new Map(products.map((p) => [p.id, p]));
  const variantById = new Map(variants.map((v) => [v.id, v]));

  // 2. Validate availability and price every line.
  const problems: string[] = [];
  const linesByStore = new Map<string, PricedLine[]>();
  for (const item of items) {
    const p = productById.get(item.productId);
    const v = item.variantId ? variantById.get(item.variantId) : undefined;
    if (
      !p || !p.isActive || p.approvalStatus !== "approved" ||
      p.store.status !== "active" || p.store.isOnVacation || p.store.deletedAt !== null ||
      (item.variantId && (!v || !v.isActive || v.productId !== p.id))
    ) {
      problems.push(`${p?.name ?? "An item"} is no longer available.`);
      continue;
    }
    if (item.quantity < p.minOrderQty) {
      problems.push(`${p.name}: the minimum order is ${p.minOrderQty}.`);
      continue;
    }
    const isDigital = p.productType === "digital";
    const available = v ? v.stockQty : p.stockQty;
    if (!isDigital && available < item.quantity) {
      problems.push(available > 0 ? `${p.name}: only ${available} left.` : `${p.name} is out of stock.`);
      continue;
    }
    const unitPrice = v ? v.price : p.unitPrice;
    const perUnitDiscount =
      p.discountType === "flat" ? Prisma.Decimal.min(p.discountValue, unitPrice)
      : p.discountType === "percent" ? percentOf(unitPrice, p.discountValue)
      : ZERO;
    const line: PricedLine = {
      productId: p.id,
      variantId: v?.id ?? null,
      productName: p.name,
      variantLabel: v?.label ?? null,
      sku: v?.sku ?? p.sku,
      thumbnailFileId: p.thumbnailFileId,
      quantity: item.quantity,
      unitPrice,
      discountAmount: perUnitDiscount.mul(item.quantity),
      lineTotal: unitPrice.minus(perUnitDiscount).mul(item.quantity),
      isDigital,
    };
    linesByStore.set(p.storeId, [...(linesByStore.get(p.storeId) ?? []), line]);
  }
  if (problems.length) throw new ActionError("cart_changed", `Your cart changed. ${problems.join(" ")}`);

  // 3. Addresses, settings, tax, shipping methods.
  const shipping = await resolveAddress(tx, customerId, input.shippingAddress);
  const billing = input.billingSameAsShipping ? null : await resolveAddress(tx, customerId, input.billingAddress!);
  const country = await tx.country.findUnique({ where: { iso2: shipping.countryIso2 }, select: { isShippingEnabled: true } });
  if (!country?.isShippingEnabled) throw new ActionError("country_not_supported", "We don't ship to that country yet.");

  const [freeThreshold, commissionDefault, codMax] = await Promise.all([
    getNumberSetting("free_delivery_threshold", 50, tx),
    getNumberSetting("commission_rate_default", 10, tx),
    getNumberSetting("cod_max_amount", 1000, tx),
  ]);
  const taxRate = await tx.taxRate.findFirst({
    where: { countryIso2: shipping.countryIso2, isActive: true, OR: [{ regionCode: shipping.region ?? null }, { regionCode: null }] },
    orderBy: { regionCode: { sort: "asc", nulls: "last" } },
    select: { ratePercent: true },
  });
  const taxPercent = taxRate?.ratePercent ?? ZERO;

  const storeIds = [...linesByStore.keys()];
  const options = await tx.cartStoreOption.findMany({ where: { cartId, storeId: { in: storeIds } }, select: { storeId: true, shippingMethodId: true, note: true } });
  const optionByStore = new Map(options.map((o) => [o.storeId, o]));
  const methods = await tx.shippingMethod.findMany({
    where: { isActive: true, OR: [{ code: DEFAULT_SHIPPING_CODE }, { id: { in: options.map((o) => o.shippingMethodId) } }] },
    select: { id: true, code: true, baseFee: true },
  });
  const defaultMethod = methods.find((m) => m.code === DEFAULT_SHIPPING_CODE);

  // 4. Coupons (seller coupons only; one per seller). Locked because usage_count is incremented.
  const coupons = new Map<string, CouponRow>();
  if (input.couponCodes.length) {
    const codes = [...new Set(input.couponCodes)];
    const today = todayDate(now);
    const found = await tx.coupon.findMany({
      where: { code: { in: codes, mode: "insensitive" }, isActive: true, startsOn: { lte: today }, expiresOn: { gte: today } },
      select: {
        id: true, code: true, storeId: true, couponType: true, customerId: true, limitPerUser: true, discountType: true,
        discountValue: true, maxDiscount: true, minPurchase: true, discountBearer: true,
      },
    });
    for (const code of codes) {
      const c = found.find((f) => f.code.toUpperCase() === code);
      if (!c) throw new ActionError("invalid_coupon", `${code} isn't a valid coupon right now.`);
      // [A6] platform-wide coupons (store_id NULL) are an open decision (CLAUDE.md §12.9).
      if (!c.storeId) throw new ActionError("invalid_coupon", `${code} can't be used at checkout yet.`);
      if (!linesByStore.has(c.storeId)) throw new ActionError("invalid_coupon", `${code} doesn't apply to the items in your cart.`);
      if (coupons.has(c.storeId)) throw new ActionError("invalid_coupon", "Only one coupon can be used per seller.");
      if (c.customerId && c.customerId !== customerId) throw new ActionError("invalid_coupon", `${code} isn't available on your account.`);
      coupons.set(c.storeId, c);
    }
    await tx.$queryRaw`SELECT id FROM coupons WHERE id = ANY(${[...coupons.values()].map((c) => c.id).sort()}::uuid[]) ORDER BY id FOR UPDATE`;
    for (const c of coupons.values()) {
      const used = await tx.couponRedemption.count({ where: { couponId: c.id, userId: customerId } });
      if (used >= c.limitPerUser) throw new ActionError("invalid_coupon", `You've already used ${c.code}.`);
      if (c.couponType === "first_order" && (await tx.order.count({ where: { customerId } })) > 0) {
        throw new ActionError("invalid_coupon", `${c.code} is for your first order only.`);
      }
    }
  }

  // 5. Price each seller's part.
  const parts = await Promise.all(
    storeIds.map(async (storeId, index) => {
      const lines = linesByStore.get(storeId)!;
      const store = products.find((p) => p.storeId === storeId)!.store;
      const option = optionByStore.get(storeId);
      const method = (option && methods.find((m) => m.id === option.shippingMethodId)) ?? defaultMethod;
      if (!method) throw new ActionError("shipping_unavailable", `No delivery option is available for ${store.name}.`);

      const subtotal = sumMoney(lines, (l) => l.unitPrice.mul(l.quantity));
      const productDiscount = sumMoney(lines, (l) => l.discountAmount);
      const afterProduct = subtotal.minus(productDiscount);
      const allDigital = lines.every((l) => l.isDigital);
      let shippingFee =
        allDigital || (method.code === DEFAULT_SHIPPING_CODE && afterProduct.greaterThanOrEqualTo(freeThreshold)) ? ZERO : method.baseFee;

      const coupon = coupons.get(storeId);
      let couponDiscount = ZERO;
      let redemptionAmount = ZERO;
      if (coupon) {
        if (afterProduct.lessThan(coupon.minPurchase)) {
          throw new ActionError("invalid_coupon", `${coupon.code} needs a ${store.name} subtotal of at least $${coupon.minPurchase.toFixed(2)}.`);
        }
        if (coupon.couponType === "free_delivery") {
          redemptionAmount = shippingFee;
          shippingFee = ZERO;
        } else {
          const raw = coupon.discountType === "percentage" ? percentOf(afterProduct, coupon.discountValue!) : coupon.discountValue!;
          couponDiscount = Prisma.Decimal.min(raw, coupon.maxDiscount ?? raw, afterProduct);
          redemptionAmount = couponDiscount;
        }
      }
      const net = afterProduct.minus(couponDiscount);
      const taxAmount = percentOf(net, taxPercent);
      const total = net.plus(shippingFee).plus(taxAmount);
      const commissionRate = store.commissionRate ?? dec(commissionDefault);
      const commissionAmount = percentOf(net, commissionRate);
      const platformBorneCoupon = coupon?.discountBearer === "platform" ? couponDiscount : ZERO;
      const sellerNetAmount = total.minus(commissionAmount).plus(platformBorneCoupon);
      return {
        storeId, partNo: index + 1, lines, method, note: option?.note ?? null, coupon, redemptionAmount,
        subtotal, productDiscount, couponDiscount, shippingFee, taxAmount, total, commissionRate, commissionAmount,
        sellerNetAmount, net, afterProduct, platformBorneCoupon,
      };
    }),
  );

  const grandTotal = sumMoney(parts, (p) => p.total);
  if (input.paymentMethod === "cod" && grandTotal.greaterThan(codMax)) {
    throw new ActionError("cod_limit", `Cash on delivery is available for orders up to $${dec(codMax).toFixed(2)}.`);
  }

  // 6. Write the order.
  const order = await tx.order.create({
    data: {
      customerId,
      customerEmail: input.email.toLowerCase(),
      customerPhone: input.phone,
      isMultiSeller: parts.length > 1,
      subtotal: sumMoney(parts, (p) => p.subtotal),
      productDiscountTotal: sumMoney(parts, (p) => p.productDiscount),
      couponDiscountTotal: sumMoney(parts, (p) => p.couponDiscount),
      shippingTotal: sumMoney(parts, (p) => p.shippingFee),
      taxTotal: sumMoney(parts, (p) => p.taxAmount),
      grandTotal,
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentMethod === "cod" ? "cod_pending" : "pending",
      codChangeFor: input.codChangeFor ? dec(input.codChangeFor) : null,
      deliveryCode: String(randomInt(0, 10_000)).padStart(4, "0"),
      billingSameAsShipping: input.billingSameAsShipping,
      termsAcceptedAt: now,
      placedAt: now,
    },
    select: { id: true, orderNumber: true },
  });
  await tx.orderAddress.createMany({
    data: [orderAddressData(order.id, "shipping", shipping), ...(billing ? [orderAddressData(order.id, "billing", billing)] : [])],
  });

  const placed: PlacedSubOrder[] = [];
  const ledger: LedgerEntryInput[] = [];
  for (const part of parts) {
    const sub = await tx.subOrder.create({
      data: {
        orderId: order.id, storeId: part.storeId, partNo: part.partNo, status: "pending", shippingMethodId: part.method.id,
        subtotal: part.subtotal, productDiscount: part.productDiscount, couponDiscount: part.couponDiscount,
        shippingFee: part.shippingFee, taxAmount: part.taxAmount, total: part.total, commissionRate: part.commissionRate,
        commissionAmount: part.commissionAmount, sellerNetAmount: part.sellerNetAmount, customerNote: part.note,
      },
      select: { id: true },
    });
    placed.push({ id: sub.id, storeId: part.storeId, partNo: part.partNo, total: part.total.toFixed(2) });

    await tx.orderItem.createMany({
      data: part.lines.map((l) => ({
        subOrderId: sub.id, productId: l.productId, variantId: l.variantId, productName: l.productName, variantLabel: l.variantLabel,
        sku: l.sku, thumbnailFileId: l.thumbnailFileId, quantity: l.quantity, unitPrice: l.unitPrice,
        discountAmount: l.discountAmount, lineTotal: l.lineTotal, status: "active" as const, isDigital: l.isDigital,
      })),
    });
    await tx.subOrderStatusHistory.create({ data: { subOrderId: sub.id, fromStatus: null, toStatus: "pending", changedBy: customerId } });

    // Stock: guarded decrements on rows locked above; physical goods only.
    for (const l of part.lines.filter((x) => !x.isDigital)) {
      let balance: number;
      if (l.variantId) {
        const rows = await tx.$queryRaw<{ stock_qty: number }[]>`
          UPDATE product_variants SET stock_qty = stock_qty - ${l.quantity}, updated_at = now()
          WHERE id = ${l.variantId}::uuid AND stock_qty >= ${l.quantity} RETURNING stock_qty`;
        if (rows.length === 0) throw new ActionError("cart_changed", `${l.productName} just sold out.`);
        balance = rows[0].stock_qty;
        await tx.$executeRaw`
          UPDATE products SET stock_qty = GREATEST(stock_qty - ${l.quantity}, 0), stock_updated_at = now(), updated_at = now()
          WHERE id = ${l.productId}::uuid`;
      } else {
        const rows = await tx.$queryRaw<{ stock_qty: number }[]>`
          UPDATE products SET stock_qty = stock_qty - ${l.quantity}, stock_updated_at = now(), updated_at = now()
          WHERE id = ${l.productId}::uuid AND stock_qty >= ${l.quantity} RETURNING stock_qty`;
        if (rows.length === 0) throw new ActionError("cart_changed", `${l.productName} just sold out.`);
        balance = rows[0].stock_qty;
      }
      await tx.stockMovement.create({
        data: { productId: l.productId, variantId: l.variantId, deltaQty: -l.quantity, reason: "order_placed", subOrderId: sub.id, balanceAfter: balance, createdBy: customerId },
      });
    }

    if (part.coupon) {
      await tx.couponRedemption.create({
        data: { couponId: part.coupon.id, userId: customerId, orderId: order.id, subOrderId: sub.id, discountAmount: part.redemptionAmount },
      });
      await tx.coupon.update({ where: { id: part.coupon.id }, data: { usageCount: { increment: 1 } } });
    }

    // Ledger: held until delivery + payout_delay_days. Store side sums to seller_net_amount.
    const base = { orderId: order.id, subOrderId: sub.id, status: "on_hold" as const };
    const store = { ...base, account: "store" as const, storeId: part.storeId };
    const sellerCoupon = part.coupon?.discountBearer === "seller" ? part.couponDiscount : ZERO;
    ledger.push(
      { ...store, entryType: "sale", amount: part.afterProduct },
      { ...store, entryType: "coupon_expense", amount: sellerCoupon.neg(), couponId: part.coupon?.id },
      { ...store, entryType: "shipping_income", amount: part.shippingFee },
      { ...store, entryType: "tax_collected", amount: part.taxAmount },
      { ...store, entryType: "commission", amount: part.commissionAmount.neg() },
      { ...base, account: "platform", entryType: "commission", amount: part.commissionAmount },
      { ...base, account: "platform", entryType: "coupon_expense", amount: part.platformBorneCoupon.neg(), couponId: part.coupon?.id },
    );
  }
  await postLedgerEntries(tx, ledger.filter((e) => !dec(e.amount).isZero()));

  const payment = await tx.payment.create({
    data: {
      orderId: order.id,
      provider: input.paymentMethod === "cod" ? "cod" : "stripe",
      method: input.paymentMethod === "cod" ? "cod" : "card",
      amount: grandTotal,
      currency: "USD",
      // No PaymentIntent exists yet; "processing" until Stripe (or the courier, for COD) confirms.
      status: "processing",
    },
    select: { id: true },
  });

  // 7. Clear the purchased items; drop delivery options for sellers no longer in the cart.
  await tx.cartItem.deleteMany({ where: { cartId, id: { in: items.map((i) => i.id) } } });
  const remaining = await tx.cartItem.findMany({ where: { cartId }, select: { product: { select: { storeId: true } } } });
  const stillInCart = new Set(remaining.map((r) => r.product.storeId));
  await tx.cartStoreOption.deleteMany({ where: { cartId, storeId: { in: storeIds.filter((s) => !stillInCart.has(s)) } } });

  return {
    orderId: order.id,
    orderNumber: order.orderNumber.toString(),
    grandTotal: grandTotal.toFixed(2),
    paymentId: payment.id,
    paymentMethod: input.paymentMethod,
    subOrders: placed,
  };
}
