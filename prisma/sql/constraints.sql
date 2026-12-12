-- CHECK constraints Prisma can't express (CLAUDE.md §12.5; doc §8 "Constraints", §23).
-- Naming: ck_<table>__<rule>. Prisma ignores CHECK constraints in diffs, so they are never dropped.
-- citext columns are cast to text in regex checks: `~` on citext is case-insensitive.

-- identity & reference ----------------------------------------------------------------------
ALTER TABLE "users"
  ADD CONSTRAINT "ck_users__email_format" CHECK ("email"::text ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  ADD CONSTRAINT "ck_users__phone_country_code" CHECK ("phone_country_code" ~ '^\+\d{1,4}$');

ALTER TABLE "tax_rates"
  ADD CONSTRAINT "ck_tax_rates__rate_percent" CHECK ("rate_percent" BETWEEN 0 AND 100);

ALTER TABLE "shipping_methods"
  ADD CONSTRAINT "ck_shipping_methods__days" CHECK ("min_days" >= 0 AND "max_days" >= "min_days"),
  ADD CONSTRAINT "ck_shipping_methods__base_fee" CHECK ("base_fee" >= 0);

ALTER TABLE "files"
  ADD CONSTRAINT "ck_files__size_bytes" CHECK ("size_bytes" > 0);

-- stores -------------------------------------------------------------------------------------
ALTER TABLE "stores"
  ADD CONSTRAINT "ck_stores__slug_format" CHECK ("slug"::text ~ '^[a-z0-9-]{3,60}$'),
  ADD CONSTRAINT "ck_stores__commission_rate" CHECK ("commission_rate" IS NULL OR "commission_rate" BETWEEN 0 AND 100),
  ADD CONSTRAINT "ck_stores__rating_avg" CHECK ("rating_avg" BETWEEN 0 AND 5),
  ADD CONSTRAINT "ck_stores__counters" CHECK ("rating_count" >= 0 AND "product_count" >= 0 AND "order_count" >= 0 AND "follower_count" >= 0 AND "handling_days" >= 0);

-- catalog ------------------------------------------------------------------------------------
ALTER TABLE "categories"
  ADD CONSTRAINT "ck_categories__level" CHECK ("level" IN (1, 2, 3));

ALTER TABLE "products"
  ADD CONSTRAINT "ck_products__unit_price" CHECK ("unit_price" > 0),
  ADD CONSTRAINT "ck_products__discount" CHECK (
    "discount_value" >= 0 AND (
      ("discount_type" IS NULL AND "discount_value" = 0)
      OR ("discount_type" = 'percent' AND "discount_value" <= 100)
      OR ("discount_type" = 'flat' AND "discount_value" < "unit_price")
    )),
  ADD CONSTRAINT "ck_products__shipping_cost" CHECK ("shipping_cost" IS NULL OR "shipping_cost" >= 0),
  ADD CONSTRAINT "ck_products__physical_shipping" CHECK ("product_type" <> 'physical' OR "shipping_cost" IS NOT NULL),
  ADD CONSTRAINT "ck_products__digital_delivery" CHECK ("product_type" <> 'digital' OR "delivery_type" IS NOT NULL),
  ADD CONSTRAINT "ck_products__min_order_qty" CHECK ("min_order_qty" >= 1),
  ADD CONSTRAINT "ck_products__stock_qty" CHECK ("stock_qty" >= 0),
  ADD CONSTRAINT "ck_products__rating_avg" CHECK ("rating_avg" BETWEEN 0 AND 5),
  ADD CONSTRAINT "ck_products__counters" CHECK ("low_stock_threshold" >= 0 AND "review_count" >= 0 AND "order_count" >= 0 AND "units_sold" >= 0 AND "wishlist_count" >= 0);

ALTER TABLE "product_variants"
  ADD CONSTRAINT "ck_product_variants__price" CHECK ("price" > 0),
  ADD CONSTRAINT "ck_product_variants__stock_qty" CHECK ("stock_qty" >= 0);

ALTER TABLE "product_images"
  ADD CONSTRAINT "ck_product_images__sort_order" CHECK ("sort_order" BETWEEN 0 AND 7);

ALTER TABLE "product_seo"
  ADD CONSTRAINT "ck_product_seo__previews" CHECK (("max_snippet" IS NULL OR "max_snippet" >= -1) AND ("max_video_preview" IS NULL OR "max_video_preview" >= -1));

ALTER TABLE "stock_movements"
  ADD CONSTRAINT "ck_stock_movements__delta_qty" CHECK ("delta_qty" <> 0),
  ADD CONSTRAINT "ck_stock_movements__balance_after" CHECK ("balance_after" >= 0);

-- merchandising ------------------------------------------------------------------------------
ALTER TABLE "banners"
  ADD CONSTRAINT "ck_banners__window" CHECK ("starts_at" IS NULL OR "ends_at" IS NULL OR "ends_at" > "starts_at");

ALTER TABLE "flash_deals"
  ADD CONSTRAINT "ck_flash_deals__window" CHECK ("ends_at" > "starts_at");

ALTER TABLE "flash_deal_items"
  ADD CONSTRAINT "ck_flash_deal_items__deal_price" CHECK ("deal_price" >= 0),
  ADD CONSTRAINT "ck_flash_deal_items__qty" CHECK ("qty_allocated" >= 0 AND "qty_claimed" BETWEEN 0 AND "qty_allocated");

-- customer & cart ----------------------------------------------------------------------------
ALTER TABLE "addresses"
  ADD CONSTRAINT "ck_addresses__phone_country_code" CHECK ("phone_country_code" ~ '^\+\d{1,4}$');

ALTER TABLE "wishlist_items"
  ADD CONSTRAINT "ck_wishlist_items__price_at_add" CHECK ("price_at_add" >= 0);

ALTER TABLE "carts"
  ADD CONSTRAINT "ck_carts__owner" CHECK ("user_id" IS NOT NULL OR "guest_token" IS NOT NULL);

ALTER TABLE "cart_items"
  ADD CONSTRAINT "ck_cart_items__quantity" CHECK ("quantity" > 0);

-- orders -------------------------------------------------------------------------------------
ALTER TABLE "orders"
  ADD CONSTRAINT "ck_orders__amounts" CHECK (
    "subtotal" >= 0 AND "product_discount_total" >= 0 AND "coupon_discount_total" >= 0
    AND "shipping_total" >= 0 AND "tax_total" >= 0 AND "grand_total" >= 0),
  ADD CONSTRAINT "ck_orders__grand_total" CHECK (
    "grand_total" = "subtotal" - "product_discount_total" - "coupon_discount_total" + "shipping_total" + "tax_total"),
  ADD CONSTRAINT "ck_orders__cod_change_for" CHECK (
    "cod_change_for" IS NULL OR ("payment_method" = 'cod' AND "cod_change_for" >= 0));

ALTER TABLE "sub_orders"
  ADD CONSTRAINT "ck_sub_orders__amounts" CHECK (
    "subtotal" >= 0 AND "product_discount" >= 0 AND "coupon_discount" >= 0 AND "shipping_fee" >= 0
    AND "tax_amount" >= 0 AND "total" >= 0 AND "commission_amount" >= 0 AND "seller_net_amount" >= 0),
  ADD CONSTRAINT "ck_sub_orders__commission_rate" CHECK ("commission_rate" BETWEEN 0 AND 100),
  ADD CONSTRAINT "ck_sub_orders__part_no" CHECK ("part_no" >= 1);

ALTER TABLE "order_items"
  ADD CONSTRAINT "ck_order_items__quantity" CHECK ("quantity" > 0),
  ADD CONSTRAINT "ck_order_items__amounts" CHECK ("unit_price" >= 0 AND "discount_amount" >= 0 AND "line_total" >= 0);

ALTER TABLE "delivery_partners"
  ADD CONSTRAINT "ck_delivery_partners__rating_avg" CHECK ("rating_avg" BETWEEN 0 AND 5),
  ADD CONSTRAINT "ck_delivery_partners__delivered_count" CHECK ("delivered_count" >= 0);

ALTER TABLE "return_request_items"
  ADD CONSTRAINT "ck_return_request_items__quantity" CHECK ("quantity" > 0);

-- finance ------------------------------------------------------------------------------------
ALTER TABLE "payments"
  ADD CONSTRAINT "ck_payments__amount" CHECK ("amount" > 0);

ALTER TABLE "saved_payment_methods"
  ADD CONSTRAINT "ck_saved_payment_methods__exp_month" CHECK ("exp_month" BETWEEN 1 AND 12);

ALTER TABLE "refunds"
  ADD CONSTRAINT "ck_refunds__amount" CHECK ("amount" > 0);

ALTER TABLE "ledger_entries"
  ADD CONSTRAINT "ck_ledger_entries__store_account" CHECK ("account" <> 'store' OR "store_id" IS NOT NULL);

ALTER TABLE "payouts"
  ADD CONSTRAINT "ck_payouts__amount" CHECK ("amount" > 0);

-- promotions ---------------------------------------------------------------------------------
ALTER TABLE "coupons"
  ADD CONSTRAINT "ck_coupons__code_format" CHECK ("code"::text ~ '^[A-Z0-9]{4,20}$'),
  ADD CONSTRAINT "ck_coupons__dates" CHECK ("expires_on" > "starts_on"),
  ADD CONSTRAINT "ck_coupons__limit_per_user" CHECK ("limit_per_user" >= 1),
  ADD CONSTRAINT "ck_coupons__discount" CHECK (
    ("coupon_type" = 'free_delivery' AND "discount_type" IS NULL AND "discount_value" IS NULL)
    OR ("coupon_type" <> 'free_delivery' AND "discount_type" IS NOT NULL AND "discount_value" > 0
        AND ("discount_type" <> 'percentage' OR "discount_value" <= 100))),
  ADD CONSTRAINT "ck_coupons__amounts" CHECK (
    "min_purchase" >= 0 AND ("max_discount" IS NULL OR "max_discount" >= 0) AND "usage_count" >= 0);

ALTER TABLE "coupon_redemptions"
  ADD CONSTRAINT "ck_coupon_redemptions__discount_amount" CHECK ("discount_amount" >= 0);

-- reviews ------------------------------------------------------------------------------------
ALTER TABLE "product_reviews"
  ADD CONSTRAINT "ck_product_reviews__rating" CHECK ("rating" BETWEEN 1 AND 5);

-- messaging & system -------------------------------------------------------------------------
ALTER TABLE "conversations"
  ADD CONSTRAINT "ck_conversations__seller_store" CHECK ("channel" <> 'seller' OR "store_id" IS NOT NULL),
  ADD CONSTRAINT "ck_conversations__unread" CHECK ("customer_unread_count" >= 0);

ALTER TABLE "support_tickets"
  ADD CONSTRAINT "ck_support_tickets__subject_length" CHECK (char_length("subject") >= 4),
  ADD CONSTRAINT "ck_support_tickets__description_length" CHECK (char_length("description") >= 20);

ALTER TABLE "ai_generation_usage"
  ADD CONSTRAINT "ck_ai_generation_usage__tokens_used" CHECK ("tokens_used" IS NULL OR "tokens_used" >= 0);
