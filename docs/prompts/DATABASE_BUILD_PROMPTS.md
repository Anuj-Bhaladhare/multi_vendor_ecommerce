# Database build — step-by-step prompts for Claude Code

Paste **one prompt at a time** into Claude Code CLI from the repo root (`multi_vendor_ecommerce/`). Wait for it to finish, review the diff, run the check listed under the prompt, commit, then move to the next step.

Suggested commit after each step: `git add -A && git commit -m "db: step N — <name>"`

---

## Step 0 — Audit the setup (no code changes)

```text
Read CLAUDE.md (especially §12) and docs/DATABASE_ARCHITECTURE.md fully.

Then inspect the repo WITHOUT changing anything:
- package.json: versions of next, prisma, @prisma/client, typescript; existing db:* scripts
- prisma/ folder: schema file(s), generator (prisma-client-js or prisma-client + output), datasource, existing migrations
- prisma.config.ts if present
- .env.example / .env variable names (do not print secret values)
- lib/ for an existing Prisma client

Report back:
1. Prisma version and whether it supports: uuid(7), multi-file schema (prisma/schema/ folder), postgresqlExtensions / extensions in datasource, @db.Citext, TypedSQL.
2. Any existing models/migrations and whether they conflict with the architecture doc.
3. Exactly what you will change in Step 1.

Do not write any code in this step. Stop and wait for me.
```

✅ Check: you agree with the plan it reports.

---

## Step 1 — Foundation: datasource, extensions, client, scripts

```text
Step 1 of the database build. Follow CLAUDE.md §12.1–12.3.

Do:
1. Convert the schema to the multi-file layout prisma/schema/ (if the installed Prisma supports it; otherwise keep one schema.prisma with clearly separated sections). Create base.prisma with generator + datasource (DATABASE_URL + DIRECT_URL, or configure them in prisma.config.ts if the repo uses it).
2. Enable Postgres extensions pgcrypto, citext, pg_trgm (datasource `extensions` if supported, AND `CREATE EXTENSION IF NOT EXISTS` in the first migration SQL).
3. Create enums.prisma with EVERY enum the architecture doc defines (all `IN (...)` lists in docs/DATABASE_ARCHITECTURE.md §8). Use the exact lower-case values; PascalCase enum names; @@map to snake_case names. Examples: UserStatus, RoleScope, SessionSurface, AuthTokenPurpose, NotificationChannel, AccountRequestType, AccountRequestStatus, FilePurpose, FileVisibility, FileScanStatus, StoreStatus, PayoutSchedule, CategoryLevel is NOT an enum (smallint + check), ProductType, ProductUnit, DeliveryType, DiscountType, ApprovalStatus, ApprovalRequestType, ApprovalRequestStatus, StockMovementReason, BannerPlacement, AddressType, CartStatus, PaymentMethod, PaymentStatus, SubOrderStatus, SettlementStatus, OrderItemStatus, ShipmentStatus, ShipmentEventSource, ReturnStatus, PaymentProvider, PaymentMethodKind, PaymentIntentStatus, RefundStatus, CostBearer, LedgerAccount, LedgerEntryType, LedgerStatus, PayoutTrigger, PayoutStatus, CouponType, CouponDiscountType, ReplyAuthorType, ConversationChannel, ConversationStatus, MessageSenderType, TicketType, TicketPriority, TicketStatus, TicketAuthorType, AiFeature, MaxImagePreview, OrderAddressKind, ProductFileKind, PartnerStatus, Locale.
4. Create lib/db.ts: PrismaClient singleton cached on globalThis in development, `import 'server-only'`.
5. Add missing package.json scripts: db:generate, db:migrate, db:deploy, db:seed, db:studio, db:reset.
6. Update .env.example with DATABASE_URL and DIRECT_URL placeholders.

Do NOT create any models yet. Run `prisma format` and `prisma validate`. Create the migration `init_extensions_enums` with `prisma migrate dev`. Show me the list of enums with their values, then stop.
```

✅ Check: `npx prisma validate` passes, migration folder exists.

---

## Step 2 — Identity, reference data and files

```text
Step 2. Build prisma/schema/identity.prisma, reference.prisma and files.prisma from docs/DATABASE_ARCHITECTURE.md §8.1, §8.2, §8.3.

Models: User, Role, Permission, RolePermission, UserRole, OauthAccount, Session, AuthToken, NotificationPreference, AccountRequest, Country, PlatformSetting, TaxRate, ShippingMethod, Carrier, File.

Rules (CLAUDE.md §12.2):
- Model PascalCase singular + @@map("<doc table name>"); fields camelCase + @map("<doc column>").
- Every column in the doc, with its exact type (@db.Uuid, @db.Citext, @db.VarChar(n), @db.Decimal(p,s), @db.Timestamptz(6), @db.Date, @db.Inet, Json @db.JsonB, Bytes).
- Nullability and defaults exactly as the doc. createdAt/updatedAt/deletedAt/createdBy/updatedBy only where the doc says (std / std+soft / std+actor).
- Junction tables are explicit models with @@id([..]).
- onDelete exactly as doc §10. Name relations when a model references User more than once.
- @@unique and @@index per doc §8 and §15 (only what Prisma can express; list the rest for Step 10).
- File.storeId points to Store, which doesn't exist yet: leave that relation out for now and add a TODO comment; it's added in Step 3.

Run prisma format, prisma validate, then `prisma migrate dev --name identity_reference_files`.
Reply with: models created, any doc column you could not map (and why), and constraints deferred to Step 10. Stop.
```

✅ Check: `npx prisma studio` shows the tables.

---

## Step 3 — Stores & vendors

```text
Step 3. Build prisma/schema/stores.prisma from docs/DATABASE_ARCHITECTURE.md §8.4.

Models: Store, StoreTaxProfile (1:1, PK = storeId), StorePayoutAccount (1:1, PK = storeId), StoreFollower (@@id([storeId, userId])).

Also:
- Add back-relations on User (ownedStores, followedStores, etc.) and on File (logo/cover/certificate relations need named relations).
- Add the File.storeId → Store relation deferred in Step 2 (onDelete SetNull).
- Add UserRole.storeId → Store relation (onDelete Cascade).
- Store.primaryCategoryId: Category doesn't exist yet — keep the scalar column, add the relation in Step 4 (TODO comment).
- commissionRate nullable (null = platform default).

Same mapping rules as Step 2. prisma format/validate, then `prisma migrate dev --name stores`. Report deferred constraints (e.g. single in-house store partial unique). Stop.
```

---

## Step 4 — Catalog, approvals, inventory

```text
Step 4. Build prisma/schema/catalog.prisma from docs/DATABASE_ARCHITECTURE.md §8.5.

Models: Category (self-relation parent/children, onDelete Restrict), Brand, Product, ProductTranslation (@@id([productId, locale])), ProductImage, ProductVariant, ProductSpecification, Tag, ProductTag (@@id), ProductSeo (1:1, PK productId), ProductFile, ProductApprovalRequest, StockMovement (BigInt autoincrement PK).

Notes:
- Product.productNumber and ProductApprovalRequest.requestNumber: BigInt @unique @default(autoincrement()).
- Product.finalPrice and Product.searchVector are generated columns: declare finalPrice as `Decimal? @db.Decimal(12,2)` and searchVector as `Unsupported("tsvector")?`, and note both for Step 10/11 raw SQL (do not compute in app code).
- ProductVariant.options is Json @db.JsonB.
- StockMovement.subOrderId: SubOrder doesn't exist yet — keep the scalar, relation in Step 6 (TODO).
- Add the Store.primaryCategory relation deferred in Step 3.
- All indexes from doc §15 that Prisma can express (composite, sort order). List partial/GIN/trigram ones for Step 10.

prisma format/validate, `prisma migrate dev --name catalog`. Report and stop.
```

---

## Step 5 — Merchandising, customer account, cart

```text
Step 5. Build prisma/schema/merchandising.prisma (§8.6) and customer.prisma (§8.7, §8.8) from docs/DATABASE_ARCHITECTURE.md.

Models: Banner, FlashDeal, FlashDealItem (@@id), Address, WishlistItem (@@id([userId, productId])), Cart, CartItem, CartStoreOption (@@id([cartId, storeId])).

Notes:
- CartItem unique (cartId, productId, variantId) must treat NULL variant as equal → Prisma @@unique won't do that; add a normal @@index now and list the NULLS NOT DISTINCT unique for Step 10.
- Cart: userId OR guestToken required → CHECK in Step 10.
- Partial uniques (one default address, one active cart per user) → Step 10.

prisma format/validate, `prisma migrate dev --name merchandising_customer_cart`. Report and stop.
```

---

## Step 6 — Orders & fulfilment

```text
Step 6. Build prisma/schema/orders.prisma from docs/DATABASE_ARCHITECTURE.md §8.9 (follow the SubOrder example in CLAUDE.md §12.4).

Models: Order, OrderAddress (@@id([orderId, kind])), SubOrder, OrderItem, SubOrderStatusHistory (BigInt PK), Shipment, ShipmentEvent (BigInt PK), DeliveryPartner, Invoice, ReturnRequest, ReturnRequestItem (@@id).

Notes:
- Order.orderNumber BigInt @unique @default(autoincrement()); the sequence will be restarted at 100000 in Step 10.
- All money Decimal(12,2); commissionRate Decimal(5,2).
- onDelete: Restrict for Order→SubOrder, Store→SubOrder, Invoice relations; Cascade for items/history/shipments/events; SetNull for OrderItem.product/variant and actor links.
- Snapshot fields on OrderItem and OrderAddress are plain columns (no relation needed except sourceAddressId SetNull).
- Add the StockMovement.subOrder relation deferred in Step 4.

prisma format/validate, `prisma migrate dev --name orders_fulfilment`. Report and stop.
```

---

## Step 7 — Payments, ledger, payouts

```text
Step 7. Build prisma/schema/finance.prisma from docs/DATABASE_ARCHITECTURE.md §8.10.

Models: Payment, SavedPaymentMethod, Refund, LedgerEntry (BigInt PK), Payout.

Notes:
- Unique Stripe ids (stripePaymentIntentId, stripeRefundId, stripePayoutId, stripeTransferId, stripePaymentMethodId) are nullable @unique — used for idempotent webhook upserts.
- LedgerEntry.amount is signed Decimal(12,2). LedgerEntry.couponId → Coupon doesn't exist yet: scalar only, relation in Step 8.
- Every relation to money tables uses onDelete: Restrict (doc §10) except LedgerEntry.payout (SetNull).
- Indexes: LedgerEntry (storeId, status, availableAt), (entryType, createdAt), (subOrderId).

prisma format/validate, `prisma migrate dev --name finance`. Report and stop.
```

---

## Step 8 — Promotions & reviews

```text
Step 8. Build prisma/schema/promotions.prisma (§8.11) and reviews.prisma (§8.12) from docs/DATABASE_ARCHITECTURE.md.

Models: Coupon, CouponRedemption, ProductReview, ReviewReply, ReviewAttachment (@@id([reviewId, fileId])).

Notes:
- Coupon.storeId nullable (platform coupon — doc assumption A6). Coupon.code is Citext; uniqueness among non-deleted coupons is a partial unique → Step 10.
- CouponRedemption @@unique([couponId, subOrderId]).
- ProductReview.orderItemId @unique; reviewNumber BigInt autoincrement unique; productId nullable SetNull.
- Add LedgerEntry.coupon relation deferred in Step 7.

prisma format/validate, `prisma migrate dev --name promotions_reviews`. Report and stop.
```

---

## Step 9 — Messaging, support, notifications, system

```text
Step 9. Build prisma/schema/messaging.prisma (§8.13, §8.14) and system.prisma (§8.15) from docs/DATABASE_ARCHITECTURE.md.

Models: Conversation, Message, MessageAttachment (@@id), SupportTicket, TicketMessage, TicketAttachment (@@id), Notification, NewsletterSubscriber, AuditLog, AiGenerationUsage.

Notes:
- SupportTicket.ticketNumber is VarChar(16) unique; its 'TK-' sequence default is set in Step 10 (make it required with no Prisma default, or use dbgenerated() after Step 10 — explain your choice).
- AuditLog: BigInt id, NO foreign keys on actorUserId/storeId/entityId (logs outlive rows). Monthly partitioning comes in Step 11; for now a normal table with indexes (entityType, entityId, createdAt).
- Notification index (userId, readAt, createdAt desc).

prisma format/validate, `prisma migrate dev --name messaging_system`.
Then print a table: every table in doc §5 (72) → Prisma model → status (done / missing). Everything must be "done". Stop.
```

✅ Check: 72 tables exist (`\dt` in psql or Prisma Studio).

---

## Step 10 — Raw SQL: checks, partial uniques, sequences, special indexes

```text
Step 10. Add everything Prisma can't express (CLAUDE.md §12.5) as raw SQL.

1. Create an empty migration: `prisma migrate dev --create-only --name constraints_indexes`.
2. Keep the source SQL in prisma/sql/constraints.sql, prisma/sql/indexes.sql, prisma/sql/sequences.sql and paste their contents into the migration.sql.

Include, using doc §8, §15, §23:
- CHECK constraints: all money ≥ 0; products discount rules (percent ≤ 100, flat < unit_price); stock_qty ≥ 0 (products, variants); rating 1–5; coupon expires_on > starts_on, percentage ≤ 100; categories.level IN (1,2,3); varchar minimum lengths (ticket subject ≥ 4, description ≥ 20); carts user_id OR guest_token; stores slug format; payment amount > 0; refund amount > 0; flash_deals ends_at > starts_at.
- Partial unique indexes: addresses(user_id) WHERE is_default AND deleted_at IS NULL; carts(user_id) WHERE status='active'; saved_payment_methods(user_id) WHERE is_default AND deleted_at IS NULL; product_approval_requests(product_id) WHERE status='pending'; coupons(code) WHERE deleted_at IS NULL; stores(is_in_house) WHERE is_in_house; cart_items(cart_id, product_id, variant_id) NULLS NOT DISTINCT; user_roles(user_id, role_id, store_id) NULLS NOT DISTINCT.
- Partial/filtered indexes from doc §15 (products browse index, stock index, featured, sub_orders unsettled).
- Trigram GIN indexes: users name/email/phone, stores name, products name, brands name.
- Sequences: restart orders.order_number at 100000; ticket_number default 'TK-' || nextval('support_ticket_number_seq') starting 20000.

Apply with `prisma migrate dev`. Then run `prisma migrate diff` (schema vs DB) and confirm Prisma does NOT try to drop these objects. If it would, explain and fix (e.g. mark with comments, adjust schema). Report and stop.
```

---

## Step 11 — Generated columns, triggers, partitioning

```text
Step 11. Create `prisma migrate dev --create-only --name generated_triggers` and add SQL (also saved under prisma/sql/triggers.sql):

1. products.final_price as a STORED generated column: unit_price minus flat discount, or unit_price * (1 - percent/100), rounded to 2 decimals. (Drop/recreate the column created in Step 4 inside this migration.)
2. products.search_vector STORED generated tsvector from name (weight A) + sku (B) + description stripped of HTML (C); GIN index.
3. updated_at is handled by Prisma @updatedAt — do NOT add triggers for it.
4. Triggers:
   - max 8 product_images per product
   - max 4 ticket_attachments per ticket
   - deferred constraint trigger: orders.grand_total = SUM(sub_orders.total)
   - product_reviews insert only when the sub-order of order_item is 'delivered'
   - ledger_entries: block UPDATE of any column except status and payout_id; block DELETE
   - audit_logs: block UPDATE and DELETE
5. Convert audit_logs to a monthly range-partitioned table on created_at (PK (id, created_at)), create partitions for the current and next 2 months, and a SQL function create_next_audit_partition() to be called by a monthly job.

Update the Prisma models where needed (finalPrice read-only — remove from create/update types by documenting it; searchVector Unsupported). Apply, run prisma validate, confirm no drift. Report and stop.
```

---

## Step 12 — Reporting views

```text
Step 12. Create `prisma migrate dev --create-only --name reporting_views` with SQL (also prisma/sql/reporting.sql):

- CREATE SCHEMA reporting;
- Materialized views from doc §20, each with a UNIQUE index so it can be refreshed CONCURRENTLY:
  mv_daily_store_sales, mv_daily_product_sales, mv_payment_method_daily, mv_store_wallet.
  Bucket days in America/New_York.
- A function reporting.refresh_all() that refreshes them concurrently.

Then in the app:
- features/reports/queries.ts with typed functions using prisma.$queryRaw (or TypedSQL if the Prisma version supports it) for: vendor wallet, admin earnings by month (in-house vs vendors vs commission), order status counts, stock report lowest first, top customers. Use the SQL in doc §22 as the reference. Return plain serialisable objects (Decimal → string).

Apply, typecheck. Report and stop.
```

---

## Step 13 — Prisma client extensions & data-access helpers

```text
Step 13. Implement the query rules from CLAUDE.md §12.6 in lib/.

1. lib/db.ts: extend the client with
   - soft-delete: default `deletedAt: null` on findMany/findFirst/findUnique/count for models with deletedAt (User, Store, Product, ProductVariant, Category, Brand, Address, Coupon, ProductReview, Banner? only if it has the column, SavedPaymentMethod, DeliveryPartner, ReviewReply); a `softDelete` helper.
   - decimal serialisation helper `toPlain()` for passing data to client components.
2. lib/auth/scope.ts: `getStoreScope()` that reads the current session and returns { storeId, userId, roles } and throws if the user doesn't belong to the store. A `withStore(where)` helper that merges `storeId`.
3. lib/audit.ts: `audit(tx, { actorUserId, action, entityType, entityId, before, after, storeId })` that redacts passwordHash, tinEncrypted, token hashes.
4. lib/ledger.ts: `postLedgerEntries(tx, entries[])` — append-only helper; `releaseMaturedFunds()` implementing doc §22 "release funds 7 days after delivery" using platform_settings.payout_delay_days.
5. lib/pagination.ts: keyset pagination helper (cursor = createdAt+id) and a page-number helper for small admin tables returning { rows, total, rangeText }.

No UI changes. Add unit tests if a test runner exists. typecheck + lint. Report and stop.
```

---

## Step 14 — Seed

```text
Step 14. Write prisma/seed.ts per CLAUDE.md §12.7 and wire it in package.json / prisma.config.ts ("prisma": { "seed": ... }).

- Idempotent upserts only.
- Base data: roles, permissions (module.action keys covering doc §14 table) + role_permissions, countries (US, CA, GB, AU, DE, FR, JP with dial codes, shipping enabled), shipping method stoa_standard (3–5 days), carriers (UPS, USPS, FedEx, DHL), tax rate 8% for US, platform settings (commission_rate_default 10, free_delivery_threshold 50, cod_max_amount 1000, payout_delay_days 7, return_window_days 30, low_stock_threshold 20, ai_generations_per_month 50), in-house store "Stoa Essentials" (is_in_house, active), top-level categories used in the designs (Men's Fashion, Women's Fashion, Electronics, Home & Kitchen, Kitchen & dining, Kids & baby, Beauty, Printables & templates), master admin from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD (argon2id or bcrypt — whichever the repo uses; ask if neither is installed).
- Demo data only when SEED_DEMO=1: 3 sellers (Marlow & Finch, Atelier Nomad, Pixel Harbor) with owners, 10 products with variants/images placeholders, 2 customers (Maya Chen, Priya Nair) with addresses, 3 orders split across sellers with sub-orders, items, payments, shipments + events, ledger entries, 1 coupon, 2 reviews with a seller reply, 1 support ticket, 1 conversation.

Run `prisma db seed` twice to prove idempotency. Report counts per table. Stop.
```

---

## Step 15 — Critical write flows (transactions)

```text
Step 15. Implement the transactional server actions listed in CLAUDE.md §12.6, with zod input schemas, using lib/audit.ts and lib/ledger.ts. No UI wiring yet — export them and cover each with a test or a script in scripts/.

1. features/checkout/actions.ts → placeOrder(cartId, checkoutInput): lock products FOR UPDATE, create Order + OrderAddresses + one SubOrder per store (part_no 1..n, commission snapshot) + OrderItems (snapshots), decrement stock + StockMovements, CouponRedemptions, Payment row (pending), on-hold LedgerEntries (sale, commission, shipping_income, tax_collected, coupon_expense), clear selected cart items. Serializable isolation; retry on serialization failure.
2. features/products/actions.ts → createProduct / updateProduct (product + children + approval request for non in-house stores; in-house auto-approved), approveRequest / denyRequest (+ notification + audit).
3. features/orders/actions.ts → changeSubOrderStatus (allowed transitions per doc §23, history row, notification, delivered_at, cancel restock).
4. features/finance/actions.ts → requestWithdrawal(storeId) (available ledger → Payout pending + payout ledger entry).
5. app/api/webhooks/stripe/route.ts → idempotent upserts on payment_intent.succeeded / payment_failed, charge.refunded, payout.paid / failed.

typecheck, lint, tests. Report and stop.
```

---

## Step 16 — Final consistency check & docs

```text
Step 16. Final verification. Do not add features.

1. Compare the Prisma schema + raw SQL against docs/DATABASE_ARCHITECTURE.md: every table (§5), column (§8), relation and onDelete (§10), index (§15), rule (§23). Output a checklist with ✅/❌ and fix every ❌ (or, if the code is right and the doc is wrong, update the doc and explain).
2. Run: prisma validate, prisma migrate status, `prisma migrate reset --force` on the dev DB followed by seed (proves migrations replay from zero), typecheck, lint, build.
3. Update docs/DATABASE_ARCHITECTURE.md where implementation decisions changed (enum names, sequence names, partitioning, anything deferred) and add a short "Implementation notes" section at the end.
4. Update CLAUDE.md §12 if any convention changed.
5. Summarise: what's done, what's deferred (doc §27 open decisions), and the next steps to wire pages to real data (doc §13 page mapping).
```

---

### Tips

- If a step's migration fails, paste the error back to Claude Code and ask it to fix **within the same step** — don't move on.
- If Claude Code tries to do more than one step, tell it: "Stop. Only do Step N."
- After Step 9 you can start wiring read-only pages (doc §13) in parallel with Steps 10–16.
