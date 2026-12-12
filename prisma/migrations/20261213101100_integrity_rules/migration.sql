-- No Prisma schema change. Source: prisma/sql/integrity.sql (Step 16: §8/§23 rules that need triggers).

-- Integrity rules from docs/DATABASE_ARCHITECTURE.md §8 / §23 that need a trigger or a regex CHECK
-- (Step 16 verification). Prisma ignores functions, triggers and CHECKs, so none of this shows as drift.

-- ---------------------------------------------------------------------------
-- §23: sub-order status transitions. Mirrors SUB_ORDER_TRANSITIONS in src/features/orders/status.ts —
-- change both together. INSERTs (checkout, seed) may start in any status; UPDATEs must follow the table.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION trg_sub_orders_status_transition() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status
     AND (OLD.status::text || '>' || NEW.status::text) <> ALL (ARRAY[
       'pending>confirmed', 'pending>cancelled',
       'confirmed>processing', 'confirmed>cancelled',
       'processing>shipped', 'processing>cancelled',
       'shipped>out_for_delivery', 'shipped>delivered', 'shipped>delivery_failed',
       'out_for_delivery>delivered', 'out_for_delivery>delivery_failed',
       'delivery_failed>out_for_delivery', 'delivery_failed>returned'
     ]) THEN
    RAISE EXCEPTION 'sub_order % cannot move from % to %', OLD.id, OLD.status, NEW.status
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS sub_orders_status_transition ON sub_orders;
CREATE TRIGGER sub_orders_status_transition
  BEFORE UPDATE OF status ON sub_orders
  FOR EACH ROW EXECUTE FUNCTION trg_sub_orders_status_transition();

-- ---------------------------------------------------------------------------
-- §8.1 user_roles.store_id: required when the role's scope is 'store'.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION trg_user_roles_store_scope() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.store_id IS NULL AND (SELECT scope FROM roles WHERE id = NEW.role_id) = 'store' THEN
    RAISE EXCEPTION 'role % is store-scoped: user_roles.store_id is required', NEW.role_id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS user_roles_store_scope ON user_roles;
CREATE TRIGGER user_roles_store_scope
  BEFORE INSERT OR UPDATE OF role_id, store_id ON user_roles
  FOR EACH ROW EXECUTE FUNCTION trg_user_roles_store_scope();

-- ---------------------------------------------------------------------------
-- §23: an active digital product needs a clean deliverable. Deferred to commit, because the product row
-- is written before its product_files row in the same transaction.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION check_digital_deliverable(p_product_id uuid) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM products p
    WHERE p.id = p_product_id
      AND p.product_type = 'digital' AND p.is_active AND p.deleted_at IS NULL
      AND NOT EXISTS (
        SELECT 1 FROM product_files pf JOIN files f ON f.id = pf.file_id
        WHERE pf.product_id = p.id AND pf.kind = 'deliverable' AND f.scan_status = 'clean'
      )
  ) THEN
    RAISE EXCEPTION 'digital product % needs a clean deliverable file to be active', p_product_id
      USING ERRCODE = 'check_violation';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION trg_products_digital_deliverable() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM check_digital_deliverable(NEW.id);
  RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION trg_product_files_digital_deliverable() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM check_digital_deliverable(OLD.product_id);
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS products_digital_deliverable ON products;
CREATE CONSTRAINT TRIGGER products_digital_deliverable
  AFTER INSERT OR UPDATE OF product_type, is_active, deleted_at ON products
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION trg_products_digital_deliverable();

DROP TRIGGER IF EXISTS product_files_digital_deliverable ON product_files;
CREATE CONSTRAINT TRIGGER product_files_digital_deliverable
  AFTER UPDATE OR DELETE ON product_files
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW EXECUTE FUNCTION trg_product_files_digital_deliverable();

-- ---------------------------------------------------------------------------
-- §8.5 products.video_url: YouTube links only (embedded on the product page).
-- ---------------------------------------------------------------------------
ALTER TABLE products DROP CONSTRAINT IF EXISTS ck_products__video_url;
ALTER TABLE products ADD CONSTRAINT ck_products__video_url CHECK (
  video_url IS NULL
  OR video_url ~ '^https://(www\.|m\.)?(youtube\.com/(watch\?v=|embed/|shorts/)|youtu\.be/)[A-Za-z0-9_-]{11}([?&#].*)?$'
);
