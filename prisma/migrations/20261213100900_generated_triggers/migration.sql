-- (removed) Prisma-generated SET DEFAULT for products.final_price / search_vector:
-- they are GENERATED ALWAYS columns, created below from prisma/sql/triggers.sql.

-- AlterTable
ALTER TABLE "audit_logs" DROP CONSTRAINT "audit_logs_pkey",
ADD CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id", "created_at");

-- CreateIndex
CREATE INDEX "idx_products__final_price" ON "products"("final_price");

-- CreateIndex
CREATE INDEX "idx_products__search_vector" ON "products" USING GIN ("search_vector");


-- ===== prisma/sql/triggers.sql =====

-- Generated columns, triggers and audit_logs partitioning (CLAUDE.md §12.5; doc §8.5, §16, §17, §23).
-- updated_at stays app-maintained by Prisma @updatedAt — no triggers for it.

-- =============================================================================================
-- 1. products.final_price — STORED generated column ("Shoppers pay")
-- PG can't turn an existing column into a generated one, so the Step 4 column is dropped and re-added.
-- =============================================================================================
ALTER TABLE "products" DROP COLUMN "final_price";
ALTER TABLE "products" ADD COLUMN "final_price" DECIMAL(12, 2) GENERATED ALWAYS AS (
  round(
    CASE "discount_type"
      WHEN 'flat'    THEN "unit_price" - "discount_value"
      WHEN 'percent' THEN "unit_price" * (1 - "discount_value" / 100)
      ELSE "unit_price"
    END, 2)
) STORED;

CREATE INDEX "idx_products__final_price" ON "products" ("final_price");

-- =============================================================================================
-- 2. products.search_vector — STORED generated tsvector + GIN
-- name (A, english) + sku (B, simple: no stemming) + description with HTML tags stripped (C, english)
-- =============================================================================================
ALTER TABLE "products" DROP COLUMN "search_vector";
ALTER TABLE "products" ADD COLUMN "search_vector" tsvector GENERATED ALWAYS AS (
  setweight(to_tsvector('english'::regconfig, coalesce("name", '')), 'A')
  || setweight(to_tsvector('simple'::regconfig, coalesce("sku", '')), 'B')
  || setweight(to_tsvector('english'::regconfig,
       regexp_replace(coalesce("description", ''), '<[^>]*>', ' ', 'g')), 'C')
) STORED;

CREATE INDEX "idx_products__search_vector" ON "products" USING gin ("search_vector");

-- =============================================================================================
-- 3. Child-count limits. The parent row is locked so concurrent inserts can't both pass the count.
-- =============================================================================================
CREATE OR REPLACE FUNCTION "trg_product_images_max_8"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM "products" WHERE "id" = NEW."product_id" FOR UPDATE;
  IF (SELECT count(*) FROM "product_images"
      WHERE "product_id" = NEW."product_id" AND "id" <> NEW."id") >= 8 THEN
    RAISE EXCEPTION 'A product can have at most 8 images (product %)', NEW."product_id"
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER "product_images_max_8"
  BEFORE INSERT OR UPDATE OF "product_id" ON "product_images"
  FOR EACH ROW EXECUTE FUNCTION "trg_product_images_max_8"();

CREATE OR REPLACE FUNCTION "trg_ticket_attachments_max_4"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM "support_tickets" WHERE "id" = NEW."ticket_id" FOR UPDATE;
  IF (SELECT count(*) FROM "ticket_attachments"
      WHERE "ticket_id" = NEW."ticket_id" AND "file_id" <> NEW."file_id") >= 4 THEN
    RAISE EXCEPTION 'A support ticket can have at most 4 attachments (ticket %)', NEW."ticket_id"
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER "ticket_attachments_max_4"
  BEFORE INSERT OR UPDATE OF "ticket_id" ON "ticket_attachments"
  FOR EACH ROW EXECUTE FUNCTION "trg_ticket_attachments_max_4"();

-- =============================================================================================
-- 4. orders.grand_total = Σ sub_orders.total — checked at COMMIT (deferred constraint trigger),
-- so checkout can insert the order and its sub-orders in any order inside one transaction.
-- =============================================================================================
CREATE OR REPLACE FUNCTION "check_order_grand_total"(p_order_id uuid) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
  v_grand_total numeric(12, 2);
  v_sum         numeric(12, 2);
BEGIN
  SELECT "grand_total" INTO v_grand_total FROM "orders" WHERE "id" = p_order_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;
  SELECT coalesce(sum("total"), 0) INTO v_sum FROM "sub_orders" WHERE "order_id" = p_order_id;
  IF v_grand_total <> v_sum THEN
    RAISE EXCEPTION 'orders.grand_total (%) <> sum of sub_orders.total (%) for order %',
      v_grand_total, v_sum, p_order_id
      USING ERRCODE = 'check_violation';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION "trg_orders_grand_total"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME = 'orders' THEN
    PERFORM "check_order_grand_total"(NEW."id");
  ELSE
    IF TG_OP IN ('UPDATE', 'DELETE') THEN
      PERFORM "check_order_grand_total"(OLD."order_id");
    END IF;
    IF TG_OP IN ('INSERT', 'UPDATE') AND (TG_OP = 'INSERT' OR NEW."order_id" <> OLD."order_id") THEN
      PERFORM "check_order_grand_total"(NEW."order_id");
    END IF;
  END IF;
  RETURN NULL;
END $$;

CREATE CONSTRAINT TRIGGER "orders_grand_total_matches"
  AFTER INSERT OR UPDATE OF "grand_total" ON "orders"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION "trg_orders_grand_total"();

CREATE CONSTRAINT TRIGGER "sub_orders_grand_total_matches"
  AFTER INSERT OR UPDATE OF "total", "order_id" OR DELETE ON "sub_orders"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION "trg_orders_grand_total"();

-- =============================================================================================
-- 5. Reviews only for delivered sub-orders (verified buyer, doc §23).
-- =============================================================================================
CREATE OR REPLACE FUNCTION "trg_product_reviews_delivered_only"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  v_status "sub_order_status";
BEGIN
  SELECT so."status" INTO v_status
  FROM "order_items" oi
  JOIN "sub_orders" so ON so."id" = oi."sub_order_id"
  WHERE oi."id" = NEW."order_item_id";

  IF v_status IS DISTINCT FROM 'delivered' THEN
    RAISE EXCEPTION 'Reviews are allowed only after delivery (order item %, sub-order status %)',
      NEW."order_item_id", coalesce(v_status::text, 'unknown')
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER "product_reviews_delivered_only"
  BEFORE INSERT ON "product_reviews"
  FOR EACH ROW EXECUTE FUNCTION "trg_product_reviews_delivered_only"();

-- =============================================================================================
-- 6. Append-only ledger: only status and payout_id may change; no deletes.
-- Compares whole rows minus the two mutable columns, so new columns are protected automatically.
-- =============================================================================================
CREATE OR REPLACE FUNCTION "trg_ledger_entries_append_only"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'ledger_entries is append-only: DELETE is not allowed (id %)', OLD."id"
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF (to_jsonb(NEW) - 'status' - 'payout_id') IS DISTINCT FROM (to_jsonb(OLD) - 'status' - 'payout_id') THEN
    RAISE EXCEPTION 'ledger_entries is append-only: only status and payout_id may be updated (id %)', OLD."id"
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER "ledger_entries_append_only"
  BEFORE UPDATE OR DELETE ON "ledger_entries"
  FOR EACH ROW EXECUTE FUNCTION "trg_ledger_entries_append_only"();

-- =============================================================================================
-- 7. audit_logs → monthly RANGE partitions on created_at, PK (id, created_at).
-- The Step 9 table is empty when this runs; rows are copied anyway so the script is safe to reuse.
-- A DEFAULT partition catches rows if the monthly job is late, so audit inserts (which share the
-- business transaction) never fail. Old partitions are retired with DETACH/DROP, not DELETE.
-- =============================================================================================
ALTER SEQUENCE "audit_logs_id_seq" OWNED BY NONE;

CREATE TABLE "audit_logs_partitioned" (
  "id"            BIGINT       NOT NULL DEFAULT nextval('audit_logs_id_seq'::regclass),
  "actor_user_id" UUID,
  "actor_role"    VARCHAR(40),
  "store_id"      UUID,
  "action"        VARCHAR(80)  NOT NULL,
  "entity_type"   VARCHAR(60)  NOT NULL,
  "entity_id"     UUID         NOT NULL,
  "before"        JSONB,
  "after"         JSONB,
  "ip_address"    INET,
  "user_agent"    TEXT,
  "created_at"    TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
) PARTITION BY RANGE ("created_at");

CREATE TABLE "audit_logs_default" PARTITION OF "audit_logs_partitioned" DEFAULT;

CREATE OR REPLACE FUNCTION "create_audit_partition"(p_month date) RETURNS text
LANGUAGE plpgsql AS $$
DECLARE
  v_start date := date_trunc('month', p_month)::date;
  v_end   date := (date_trunc('month', p_month) + interval '1 month')::date;
  v_name  text := format('audit_logs_y%sm%s', to_char(v_start, 'YYYY'), to_char(v_start, 'MM'));
  v_parent text := CASE WHEN to_regclass('"audit_logs_partitioned"') IS NOT NULL
                        THEN 'audit_logs_partitioned' ELSE 'audit_logs' END;
BEGIN
  IF to_regclass(format('%I', v_name)) IS NOT NULL THEN
    RETURN NULL;
  END IF;
  EXECUTE format('CREATE TABLE %I PARTITION OF %I FOR VALUES FROM (%L) TO (%L)',
                 v_name, v_parent, v_start::timestamptz, v_end::timestamptz);
  RETURN v_name;
END $$;

-- Monthly job: keeps the current month and the next 2 months partitioned. Idempotent.
CREATE OR REPLACE FUNCTION "create_next_audit_partition"() RETURNS SETOF text
LANGUAGE plpgsql AS $$
DECLARE
  i int;
  v_name text;
BEGIN
  FOR i IN 0..2 LOOP
    v_name := "create_audit_partition"((date_trunc('month', now()) + make_interval(months => i))::date);
    IF v_name IS NOT NULL THEN
      RETURN NEXT v_name;
    END IF;
  END LOOP;
END $$;

SELECT "create_next_audit_partition"();

INSERT INTO "audit_logs_partitioned" SELECT * FROM "audit_logs";
DROP TABLE "audit_logs";
ALTER TABLE "audit_logs_partitioned" RENAME TO "audit_logs";
ALTER SEQUENCE "audit_logs_id_seq" OWNED BY "audit_logs"."id";

-- Names match what Prisma expects for @@id([id, createdAt]) and the two @@index declarations.
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id", "created_at");
CREATE INDEX "audit_logs_entity_type_entity_id_created_at_idx" ON "audit_logs" ("entity_type", "entity_id", "created_at");
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs" USING brin ("created_at");

-- Audit rows are immutable.
CREATE OR REPLACE FUNCTION "trg_audit_logs_immutable"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only: % is not allowed', TG_OP
    USING ERRCODE = 'insufficient_privilege';
END $$;

CREATE TRIGGER "audit_logs_immutable"
  BEFORE UPDATE OR DELETE ON "audit_logs"
  FOR EACH ROW EXECUTE FUNCTION "trg_audit_logs_immutable"();
