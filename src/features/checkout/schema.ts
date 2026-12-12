import { z } from "zod";

import { moneyString } from "@/lib/money";

const phoneCountryCode = z.string().trim().regex(/^\+\d{1,4}$/, "Use a code like +1.");

export const inlineAddressSchema = z.object({
  contactName: z.string().trim().min(2, "Enter the recipient's name.").max(120),
  phoneCountryCode,
  phone: z.string().trim().regex(/^[\d\s-]{4,20}$/, "Enter a valid phone number."),
  email: z.email("Enter a valid email.").max(254).optional(),
  addressType: z.enum(["home", "office", "other"]).default("home"),
  line1: z.string().trim().min(3, "Enter the street address.").max(160),
  line2: z.string().trim().max(80).optional(),
  city: z.string().trim().min(2, "Enter the city.").max(80),
  region: z.string().trim().max(80).optional(),
  postalCode: z.string().trim().min(2, "Enter the postal code.").max(20),
  countryIso2: z.string().trim().length(2).transform((v) => v.toUpperCase()),
});
export type InlineAddressInput = z.infer<typeof inlineAddressSchema>;

/** A saved address of the customer, or a one-off address typed at checkout. */
export const checkoutAddressSchema = z.union([
  z.object({ addressId: z.uuid() }),
  inlineAddressSchema,
]);

export const placeOrderInputSchema = z
  .object({
    email: z.email("Enter a valid email.").max(254),
    phone: z.string().trim().regex(/^\+?[\d\s-]{6,24}$/, "Enter a valid phone number."),
    shippingAddress: checkoutAddressSchema,
    billingSameAsShipping: z.boolean().default(true),
    billingAddress: checkoutAddressSchema.optional(),
    paymentMethod: z.enum(["card", "cod"]),
    codChangeFor: moneyString.optional(),
    /** Seller coupon codes; at most one applies per seller. */
    couponCodes: z.array(z.string().trim().toUpperCase().regex(/^[A-Z0-9]{4,20}$/, "Invalid coupon code.")).max(10).default([]),
    termsAccepted: z.literal(true, "Accept the terms to place your order."),
  })
  .superRefine((v, ctx) => {
    if (!v.billingSameAsShipping && !v.billingAddress) {
      ctx.addIssue({ code: "custom", path: ["billingAddress"], message: "Enter a billing address." });
    }
    if (v.codChangeFor !== undefined && v.paymentMethod !== "cod") {
      ctx.addIssue({ code: "custom", path: ["codChangeFor"], message: "Change is only for cash on delivery." });
    }
  });
export type PlaceOrderInput = z.input<typeof placeOrderInputSchema>;
export type PlaceOrderParsed = z.output<typeof placeOrderInputSchema>;
