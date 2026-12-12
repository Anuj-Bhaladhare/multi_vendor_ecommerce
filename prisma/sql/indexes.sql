-- Indexes Prisma can't express (CLAUDE.md §12.5; doc §8, §15, §23). Naming: uq_/idx_<table>__<cols>.
-- Plain tables are empty when this runs, so no CONCURRENTLY (not allowed inside a migration transaction).

-- Partial unique indexes ---------------------------------------------------------------------
CREATE UNIQUE INDEX "uq_addresses__user_id_default"
  ON "addresses" ("user_id") WHERE "is_default" AND "deleted_at" IS NULL;

CREATE UNIQUE INDEX "uq_carts__user_id_active"
  ON "carts" ("user_id") WHERE "status" = 'active';

CREATE UNIQUE INDEX "uq_saved_payment_methods__user_id_default"
  ON "saved_payment_methods" ("user_id") WHERE "is_default" AND "deleted_at" IS NULL;

CREATE UNIQUE INDEX "uq_product_approval_requests__product_id_pending"
  ON "product_approval_requests" ("product_id") WHERE "status" = 'pending';

CREATE UNIQUE INDEX "uq_coupons__code_live"
  ON "coupons" ("code") WHERE "deleted_at" IS NULL;

CREATE UNIQUE INDEX "uq_stores__is_in_house"
  ON "stores" ("is_in_house") WHERE "is_in_house";

CREATE UNIQUE INDEX "uq_tax_rates__country_region_active"
  ON "tax_rates" ("country_iso2", "region_code") NULLS NOT DISTINCT WHERE "is_active";

-- NULLS NOT DISTINCT uniques ----------------------------------------------------------------
-- The schema declares these as @@unique(map: …) so Prisma knows the index exists; Prisma can't emit
-- NULLS NOT DISTINCT, so its plain version is replaced here.
DROP INDEX IF EXISTS "uq_cart_items__cart_product_variant";
CREATE UNIQUE INDEX "uq_cart_items__cart_product_variant"
  ON "cart_items" ("cart_id", "product_id", "variant_id") NULLS NOT DISTINCT;

DROP INDEX IF EXISTS "uq_user_roles__user_role_store";
CREATE UNIQUE INDEX "uq_user_roles__user_role_store"
  ON "user_roles" ("user_id", "role_id", "store_id") NULLS NOT DISTINCT;

DROP INDEX IF EXISTS "uq_categories__parent_name";
CREATE UNIQUE INDEX "uq_categories__parent_name"
  ON "categories" ("parent_id", "name") NULLS NOT DISTINCT;

-- Filtered indexes (doc §15) -------------------------------------------------------------------
CREATE INDEX "idx_products__category_browse"
  ON "products" ("category_id", "is_active") WHERE "approval_status" = 'approved' AND "deleted_at" IS NULL;

CREATE INDEX "idx_products__stock_qty"
  ON "products" ("stock_qty") WHERE "deleted_at" IS NULL;

CREATE INDEX "idx_products__featured"
  ON "products" ("is_featured") WHERE "is_featured";

CREATE INDEX "idx_sub_orders__unsettled"
  ON "sub_orders" ("settlement_status") WHERE "settlement_status" <> 'settled';

-- Trigram expression indexes (pg_trgm) ---------------------------------------------------------
-- Plain-column GIN/trigram indexes are declared in the schema instead (Prisma would otherwise drop
-- them as drift): users.phone, stores.name, products.name, brands.name, product_variants.options,
-- plus the product_variants (product_id, options) unique.
-- Queries must use the same expressions to hit these indexes, e.g.
--   WHERE (coalesce(first_name,'') || ' ' || coalesce(last_name,'')) ILIKE '%ann%'
--   WHERE lower(email::text) LIKE '%@gmail%'
CREATE INDEX "idx_users__full_name_trgm"
  ON "users" USING gin ((coalesce("first_name", '') || ' ' || coalesce("last_name", '')) gin_trgm_ops);

CREATE INDEX "idx_users__email_trgm"
  ON "users" USING gin ((lower("email"::text)) gin_trgm_ops);
