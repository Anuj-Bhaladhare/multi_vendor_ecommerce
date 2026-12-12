-- No Prisma schema change: the reporting schema is raw SQL (CLAUDE.md §12.5).

-- ===== prisma/sql/reporting.sql =====

-- Reporting schema: materialized views for dashboards and reports (doc §20, CLAUDE.md §12.5).
-- Days are bucketed in the marketplace timezone (America/New_York, assumption A3).
-- Each view has a UNIQUE index on plain columns so it can be refreshed CONCURRENTLY.
-- Prisma only manages the public schema, so nothing here is seen as drift.
-- Refresh: SELECT reporting.refresh_all();  (every 15 min + on demand, doc §20)

CREATE SCHEMA IF NOT EXISTS "reporting";

-- =============================================================================================
-- mv_daily_store_sales — one row per (day, store). Volume from sub_orders, refunds by processed day.
--   gross      = Σ sub_orders.subtotal (before discounts)
--   commission = Σ sub_orders.commission_amount
--   refunds    = Σ succeeded refunds borne by the seller
--   net        = Σ sub_orders.seller_net_amount − refunds
-- Excludes cancelled sub-orders and orders whose payment failed.
-- =============================================================================================
CREATE MATERIALIZED VIEW "reporting"."mv_daily_store_sales" AS
WITH sales AS (
  SELECT
    (so."created_at" AT TIME ZONE 'America/New_York')::date AS day,
    so."store_id",
    count(*)::int                    AS orders,
    sum(so."subtotal")               AS gross,
    sum(so."product_discount")       AS product_discount,
    sum(so."coupon_discount")        AS coupon_discount,
    sum(so."shipping_fee")           AS shipping,
    sum(so."tax_amount")             AS tax,
    sum(so."commission_amount")      AS commission,
    sum(so."seller_net_amount")      AS seller_net
  FROM "sub_orders" so
  JOIN "orders" o ON o."id" = so."order_id"
  WHERE so."status" <> 'cancelled' AND o."payment_status" <> 'failed'
  GROUP BY 1, 2
),
refunds AS (
  SELECT
    (coalesce(r."processed_at", r."created_at") AT TIME ZONE 'America/New_York')::date AS day,
    so."store_id",
    sum(r."amount") AS refunds
  FROM "refunds" r
  JOIN "sub_orders" so ON so."id" = r."sub_order_id"
  WHERE r."status" = 'succeeded' AND r."borne_by" = 'seller'
  GROUP BY 1, 2
)
SELECT
  coalesce(s.day, r.day)                         AS day,
  coalesce(s."store_id", r."store_id")           AS store_id,
  st."is_in_house",
  coalesce(s.orders, 0)                          AS orders,
  coalesce(s.gross, 0)::numeric(14, 2)            AS gross,
  coalesce(s.product_discount, 0)::numeric(14, 2) AS product_discount,
  coalesce(s.coupon_discount, 0)::numeric(14, 2)  AS coupon_discount,
  coalesce(s.shipping, 0)::numeric(14, 2)         AS shipping,
  coalesce(s.tax, 0)::numeric(14, 2)              AS tax,
  coalesce(s.commission, 0)::numeric(14, 2)       AS commission,
  coalesce(r.refunds, 0)::numeric(14, 2)          AS refunds,
  (coalesce(s.seller_net, 0) - coalesce(r.refunds, 0))::numeric(14, 2) AS net
FROM sales s
FULL JOIN refunds r ON r.day = s.day AND r."store_id" = s."store_id"
JOIN "stores" st ON st."id" = coalesce(s."store_id", r."store_id")
WITH DATA;

CREATE UNIQUE INDEX "uq_mv_daily_store_sales__day_store"
  ON "reporting"."mv_daily_store_sales" ("day", "store_id");
CREATE INDEX "idx_mv_daily_store_sales__store_day"
  ON "reporting"."mv_daily_store_sales" ("store_id", "day");

-- =============================================================================================
-- mv_daily_product_sales — one row per (day, product, store). Active (not cancelled/returned) items
-- of non-cancelled sub-orders. product_id is NULL for deleted listings, grouped into one row.
-- =============================================================================================
CREATE MATERIALIZED VIEW "reporting"."mv_daily_product_sales" AS
SELECT
  (so."created_at" AT TIME ZONE 'America/New_York')::date AS day,
  oi."product_id",
  so."store_id",
  sum(oi."quantity")::int                          AS qty,
  sum(oi."line_total")::numeric(14, 2)             AS amount,
  sum(oi."discount_amount")::numeric(14, 2)        AS discount
FROM "order_items" oi
JOIN "sub_orders" so ON so."id" = oi."sub_order_id"
JOIN "orders" o ON o."id" = so."order_id"
WHERE oi."status" = 'active' AND so."status" <> 'cancelled' AND o."payment_status" <> 'failed'
GROUP BY 1, 2, 3
WITH DATA;

CREATE UNIQUE INDEX "uq_mv_daily_product_sales__day_product_store"
  ON "reporting"."mv_daily_product_sales" ("day", "product_id", "store_id") NULLS NOT DISTINCT;
CREATE INDEX "idx_mv_daily_product_sales__product_day"
  ON "reporting"."mv_daily_product_sales" ("product_id", "day");

-- =============================================================================================
-- mv_payment_method_daily — succeeded payments per (day, store, method).
-- An order-level card payment is split across stores by each sub-order's total;
-- a sub-order-level payment (COD) counts its own amount.
-- =============================================================================================
CREATE MATERIALIZED VIEW "reporting"."mv_payment_method_daily" AS
SELECT
  (coalesce(p."captured_at", p."created_at") AT TIME ZONE 'America/New_York')::date AS day,
  so."store_id",
  p."method",
  sum(CASE WHEN p."sub_order_id" IS NOT NULL THEN p."amount" ELSE so."total" END)::numeric(14, 2) AS amount,
  count(DISTINCT p."id")::int AS count
FROM "payments" p
JOIN "sub_orders" so
  ON so."order_id" = p."order_id" AND (p."sub_order_id" IS NULL OR p."sub_order_id" = so."id")
WHERE p."status" = 'succeeded'
GROUP BY 1, 2, 3
WITH DATA;

CREATE UNIQUE INDEX "uq_mv_payment_method_daily__day_store_method"
  ON "reporting"."mv_payment_method_daily" ("day", "store_id", "method");

-- =============================================================================================
-- mv_store_wallet — one row per store, from the ledger (store account only; doc §22 wallet query).
-- gross_sales is an addition to doc §20's column list (Vendor Dashboard shows it).
-- =============================================================================================
CREATE MATERIALIZED VIEW "reporting"."mv_store_wallet" AS
SELECT
  le."store_id",
  coalesce(sum(le."amount") FILTER (WHERE le."status" = 'available'), 0)::numeric(14, 2)             AS available,
  coalesce(sum(le."amount") FILTER (WHERE le."status" = 'pending'), 0)::numeric(14, 2)               AS pending,
  coalesce(sum(le."amount") FILTER (WHERE le."status" = 'on_hold'), 0)::numeric(14, 2)               AS on_hold,
  coalesce(-sum(le."amount") FILTER (WHERE le."entry_type" = 'payout'), 0)::numeric(14, 2)           AS withdrawn,
  coalesce(-sum(le."amount") FILTER (WHERE le."entry_type" = 'commission'), 0)::numeric(14, 2)       AS commission_total,
  coalesce(sum(le."amount") FILTER (WHERE le."entry_type" = 'shipping_income'), 0)::numeric(14, 2)   AS shipping_earned,
  coalesce(sum(le."amount") FILTER (WHERE le."entry_type" = 'tax_collected'), 0)::numeric(14, 2)     AS tax_collected,
  coalesce(sum(le."amount") FILTER (WHERE le."entry_type" = 'sale'), 0)::numeric(14, 2)              AS gross_sales
FROM "ledger_entries" le
WHERE le."account" = 'store' AND le."store_id" IS NOT NULL
GROUP BY le."store_id"
WITH DATA;

CREATE UNIQUE INDEX "uq_mv_store_wallet__store"
  ON "reporting"."mv_store_wallet" ("store_id");

-- =============================================================================================
-- Refresh all views concurrently (readers are never blocked).
-- =============================================================================================
CREATE OR REPLACE FUNCTION "reporting"."refresh_all"() RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY "reporting"."mv_daily_store_sales";
  REFRESH MATERIALIZED VIEW CONCURRENTLY "reporting"."mv_daily_product_sales";
  REFRESH MATERIALIZED VIEW CONCURRENTLY "reporting"."mv_payment_method_daily";
  REFRESH MATERIALIZED VIEW CONCURRENTLY "reporting"."mv_store_wallet";
END $$;
