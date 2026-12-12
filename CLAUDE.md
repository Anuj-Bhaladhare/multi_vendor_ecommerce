# CLAUDE.md — Stoa Marketplace

Guidance for Claude when working in this repository (`multi_vendor_ecommerce/`). Read this file first, then the doc relevant to the task:

| Doc | Path | Use it for |
|---|---|---|
| Design system | `docs/DESIGN_SYSTEM.md` + `docs/stoa-tokens.css` | Any UI work |
| Product spec | `docs/PRD.md` | Features, roles, business rules |
| Database architecture | `docs/DATABASE_ARCHITECTURE.md` | **Any schema, query, migration or data work** — source of truth for tables, columns, enums, relations, indexes |
| Task prompts | `docs/prompts/` | Reusable prompts for build steps |

Current state: **Next.js + Prisma ORM + PostgreSQL are set up.** The database layer is built: all 72 tables, 13 migrations, seed, query helpers and the transactional actions (see §12 and doc §29). Pages still read mock data — wire them per §12.8.

## 1. Project

**Stoa** is a multi-vendor marketplace (independent sellers, one storefront) with three surfaces:

| Surface | Users | Shell |
|---|---|---|
| **Storefront** | Shoppers | Utility bar + glass header + footer |
| **Seller hub** (`/vendor`) | Vendors | Dark icon rail + section panel + 64px header |
| **Admin console** (`/admin`) | Marketplace staff | Same shell as seller hub, different rail sections |

Non-negotiable product rules:
- Every product, everywhere, shows its **seller name** (store icon + name).
- One cart can contain items from many sellers; orders are **split per seller** for fulfilment and tracking.
- Payments go through **Stripe** (shown in footers and settings: "Payments · Stripe").
- Every data view implements **Default / Loading / Empty / Error** states.

## 2. Before you change anything

1. **Inspect, don't assume.** Check `package.json`, `next.config.*`, `tsconfig.json`, `components.json` (shadcn), `prisma/` (schema, `prisma.config.ts` if present, migrations), `.env.example`, and the existing `app/` tree. Match what exists (App Router vs Pages, Tailwind v3 vs v4, `src/` dir or not, package manager lockfile).
2. If something below conflicts with the actual repo, **the repo wins** — then update this file.
3. Reuse an existing component before creating one. Search `components/` first.
4. Ask before adding dependencies, new top-level folders, or changing tokens.

## 3. Tech stack (target)

Confirm each item against `package.json`; items marked *(verify)* were not visible from the design.

- **Next.js** (App Router) + **React** + **TypeScript** (strict) *(verify version)*
- **Tailwind CSS** themed entirely from CSS variables in `stoa-tokens.css` *(verify v3 or v4)*
- **shadcn/ui** (Radix) — the design maps every element to a shadcn component (`data-ui="Card"`, `Tabs`, `DropdownMenu`, `Badge`, `AlertDialog`, `Sheet`, `Sonner`, `Pagination`, `Command`, `Progress`, `Skeleton`, …)
- **lucide-react** icons (the only icon set)
- **Chart.js** via `react-chartjs-2` for reports (the design uses Chart.js 4.4) *(verify)*
- **next/font/google**: Bricolage Grotesque, Instrument Sans, JetBrains Mono
- Forms: `react-hook-form` + `zod` *(verify / ask before adding)*
- Data tables: `@tanstack/react-table` *(verify / ask before adding)*
- Toasts: `sonner`
- Payments: Stripe
- **Database: PostgreSQL 16+** — installed
- **ORM: Prisma** (`prisma` + `@prisma/client`) — installed; check the version and generator (`prisma-client-js` or the newer `prisma-client` with explicit `output`) in `package.json` / `schema.prisma` and follow what's there
- Object storage for uploads (S3/R2) and Redis for cache/rate limits *(not yet chosen — ask)*

## 4. Project structure

Adapt to the existing layout; this is the intended shape.

```
app/
  layout.tsx                 # fonts, globals.css, <Toaster/>
  globals.css                # stoa-tokens.css contents + Tailwind layers
  (storefront)/
    layout.tsx               # UtilityBar, SiteHeader, SiteFooter
    page.tsx                 # Home
    category/[slug]/page.tsx
    product/[id]/page.tsx
    stores/page.tsx          # All stores
    stores/[slug]/page.tsx   # Vendor store
    cart/page.tsx
    checkout/page.tsx
    checkout/payment/page.tsx
    order-success/page.tsx
    account/                 # User dashboard: profile, orders, orders/[id], orders/[id]/track,
                             # wishlist, addresses, chat, support
  (auth)/login, register, vendor/login, vendor/register
  vendor/
    layout.tsx               # DashboardShell variant="vendor"
    page.tsx                 # Dashboard
    products/ , products/new/ , products/[id]/edit/
    orders/ , orders/[id]/
    reviews/ , coupons/ , profile/ , password/
    reports/orders/ , reports/products/ , reports/transactions/
  admin/
    layout.tsx               # DashboardShell variant="admin"
    page.tsx                 # Dashboard
    orders/
    products/ , products/new/ , products/[id]/
    vendor-products/         # new / update / approved / denied requests (tab via ?status=)
    customers/ , reviews/
    vendors/ , vendors/new/
    reports/earnings/ , reports/orders/ , reports/products/ , reports/stock/
components/
  ui/                        # shadcn primitives (restyled with tokens) — no business logic
  shell/                     # DashboardShell, AppRail, SectionPanel, DashboardHeader, UserMenu,
                             # SiteHeader, UtilityBar, SiteFooter, Breadcrumbs
  data/                      # DataTable, TableToolbar, MobileRowCards, Pagination, FilterPanel,
                             # StatChips, StatCard, StatusBadge, EmptyState, ErrorState, LoadingSkeleton
  charts/                    # LineChart, BarChart, DoughnutChart, chart-theme.ts
  commerce/                  # ProductCard (grid|row|skeleton), SellerTag, Price, Rating, CartButton
  forms/                     # FormField, PhoneInput, ImageUpload, form sections
features/<domain>/           # orders, products, vendors, customers, reviews, reports, cart, checkout
  components/  hooks/
  queries.ts                 # server-only reads (Prisma) — import 'server-only'
  actions.ts                 # Server Actions (zod-validated mutations, Prisma transactions)
  schema.ts                  # zod schemas (forms + action input)
  types.ts                   # UI/domain types (derive from Prisma types where possible)
prisma/
  schema/                    # multi-file schema, one file per module (see §12.3)
  migrations/                # generated by prisma migrate — committed, never edited after apply
  seed.ts                    # roles, permissions, countries, shipping methods, carriers, settings, Stoa Essentials
  sql/                       # raw SQL snippets appended to migrations (checks, partial indexes, triggers, views)
lib/
  db.ts                      # PrismaClient singleton (+ extensions)
  utils.ts                   # cn()
  format.ts                  # money(), num(), fmtDate(), fmtDateTime(), compactMoney()
  csv.ts                     # exportCsv(filename, rows)
  nav.ts                     # ADMIN_NAV, VENDOR_NAV (rail + panel config)
  status.ts                  # status → tone map
types/
```

Route names above are **proposed**, derived from the design file names. Keep the mapping in §11 up to date if you choose different URLs.

## 5. Styling rules

- **Tokens only.** Copy `stoa-tokens.css` into `app/globals.css` unchanged. Never hard-code hex, rgb, oklch, px radii, shadows or durations in components.
- Use Tailwind utilities that resolve to tokens (`bg-primary`, `text-muted-foreground`, `rounded-lg`, `shadow-sm`, `font-display`). For Tailwind v4 map variables in `@theme inline { … }`; for v3 use the `theme.extend` block in `DESIGN_SYSTEM.md` §Tailwind / Design System page.
- shadcn variable names (`--background`, `--foreground`, `--card`, `--muted`, `--border`, `--ring`, `--primary`, …) must alias Stoa tokens (e.g. `--background: var(--bg)`), not new colors.
- Arbitrary values only for token references: `h-[46px]` is fine for documented control heights; `bg-[#0a0]` is not.
- Compose classes with `cn()`; component variants with `cva`.
- Pills (`rounded-full`) for buttons, badges, tabs, search; `rounded-lg` for dashboard cards; `rounded-[var(--radius-sm)]` for form fields.
- Separate surfaces with shadows (`shadow-xs/sm`), not borders. Dividers: `shadow-[inset_0_-1px_0_var(--border)]`.
- `tabular-nums` on every number. `text-pretty` on descriptions.
- Jade only for actions/active states; saffron only for deals. See `DESIGN_SYSTEM.md` §1.

## 6. Component architecture

- **Server Components by default.** Add `"use client"` only for interactivity (menus, filters, charts, forms, drawer state). Keep client islands small; pass serialisable props.
- **Layers:** `components/ui` (primitives) → `components/{shell,data,charts,commerce,forms}` (shared, design-specific) → `features/<domain>` (domain-specific) → `app/**/page.tsx` (composition + data loading only).
- One component per file, PascalCase filename = export name. Named exports (pages/layouts excepted).
- Props typed with an exported `interface XProps`. No `any`. Extend native props where relevant (`React.ComponentProps<'button'>`).
- **Config over markup:** navigation (rail + panel groups + counts), table columns, filter fields, status tones and chart series live in typed config objects, not hard-coded JSX.
- **Shared shells:** admin and vendor pages must use `DashboardShell` with a `nav` config — never copy the sidebar/header per page.
- **DataTable** must support: sorting, search, filters (draft → Apply / Reset), pagination ("Showing 1–10 of N"), CSV export of the *filtered* set, horizontal scroll on tablet and **card layout below 640px**, plus the four states.
- **Report pages** follow one template: page header → Tabs (route links) → FilterPanel → StatChips/StatCards → Chart card(s) → DataTable card.
- **Charts** read colors from CSS variables at runtime (`chart-theme.ts`), register only needed Chart.js parts, and render HTML legends.
- **States:** wrap async views with Suspense + `loading.tsx` skeletons; `error.tsx` renders the destructive Alert with Retry (`reset()`); empty states via `<EmptyState icon title description action/>`.

## 7. Data & state

- Fetch in Server Components or Route Handlers/Server Actions; mutations via **Server Actions** with `zod` validation, then `revalidatePath`/`revalidateTag`.
- URL is the source of truth for list state: `?q=&status=&seller=&category=&sort=&page=`. Tabs/filters/pagination read and write search params so views are shareable and back-button safe.
- Local UI state (drawer open, menu open, draft filters) stays in the component. Use a global store only for the cart/wishlist *(ask before adding a library)*.
- Domain types in `features/<domain>/types.ts`; never duplicate a type across features.
- **Money is `Decimal`** (`@db.Decimal(12,2)` in Prisma, `NUMERIC(12,2)` in Postgres) — never `Float`. Do arithmetic with `Prisma.Decimal` on the server; convert to string/number only when serialising to the client, and format with `lib/format.ts`. (Stripe API calls convert to integer cents at the boundary.)
- Pages read data through `features/<domain>/queries.ts`; never call Prisma from client components or from `components/`.
- Mock data (`features/<domain>/mock.ts`) is only for pages whose tables don't exist yet; replace it with real queries as each module's schema lands.

## 8. Responsiveness

Follow `DESIGN_SYSTEM.md` §6 exactly:
- Dashboard sidebar becomes an overlay drawer **< 1024px**; header extras show only when main content **≥ 1000px**; mobile layout (16px padding, tables → cards, 1-col filters) **< 640px**.
- Prefer Tailwind container queries (`@container`) on the main content area so the collapsed/expanded sidebar is accounted for; fall back to viewport breakpoints (`lg:` 1024, `sm:` 640) if container queries aren't set up.
- Test at 390, 768, 1024, 1280 and 1440 px.

## 9. Coding standards

- TypeScript strict, no `@ts-ignore` without a comment explaining why.
- ESLint + Prettier as configured in the repo; fix lint before finishing.
- Naming: components `PascalCase`, hooks `useCamelCase`, utils `camelCase`, constants `SCREAMING_SNAKE`, route folders `kebab-case`, booleans `is/has/can`.
- Imports via `@/` alias; order: react/next → external → `@/components` → `@/features` → `@/lib` → relative.
- Small, pure helpers in `lib/`; no business logic in `components/ui`.
- Accessibility (required, not optional): labels for inputs, `aria-label` on icon buttons, roles/ARIA from `DESIGN_SYSTEM.md` §11, keyboard support (Escape, focus trap in dialogs), focus rings visible.
- Use `next/link` for navigation, `next/image` for product images (aspect-locked frame + striped placeholder fallback).
- Copy: sentence case, plain and specific; reuse wording from the designs.
- No comments that restate code; comment only non-obvious decisions.

## 10. Workflow for Claude

1. Read the relevant design reference (§11) and `DESIGN_SYSTEM.md` sections before building a page.
2. List the shared components the page needs; build/extend those first, then compose the page.
3. Implement all four states and the mobile layout in the same change.
4. Keep diffs focused: don't refactor or restyle unrelated code. Suggest broader changes instead of applying them.
5. Run `typecheck`, `lint` and `build` (scripts as defined in `package.json`) before declaring done. For schema changes also run `prisma validate`, `prisma format` and `prisma migrate dev`.
6. When a token, component API or convention changes, update `DESIGN_SYSTEM.md` / this file in the same change. When the schema deviates from `DATABASE_ARCHITECTURE.md`, update that doc in the same change.

## 11. Design reference map

Design files (`*.dc.html`) are the visual spec; screenshots in `uploads/` are the original briefs.

| Design file | Proposed route |
|---|---|
| Design System | — (tokens & component reference) |
| Home | `/` |
| Category Page | `/category/[slug]` |
| Product Detail | `/product/[id]` |
| All Stores · Vendor Store | `/stores` · `/stores/[slug]` |
| Cart · Checkout · Payment · Order Success | `/cart` · `/checkout` · `/checkout/payment` · `/order-success` |
| Login · Register | `/login` · `/register` |
| User Dashboard · UserOrder · UserOrderDetails · UserTrackOrder · UserWishlist · UserAddress · UserChat · SupportTickit · Order Tracking Dashboard | `/account/**` |
| Vendor Login · Vendor Register | `/vendor/login` · `/vendor/register` |
| Vendor Dashboard | `/vendor` |
| Vendor Product List · Vendor Add Product · Vendor Edit Product | `/vendor/products` · `/new` · `/[id]/edit` |
| Vendor Order List · Vendor Order Details | `/vendor/orders` · `/[id]` |
| Vendor Product Reviews · Vendor Coupon | `/vendor/reviews` · `/vendor/coupons` |
| Vendor Order / Product / Transaction Report | `/vendor/reports/{orders,products,transactions}` |
| Vendor Profile · Vendor Change Password | `/vendor/profile` · `/vendor/password` |
| AdminDashboard | `/admin` |
| AdminAllOrder | `/admin/orders` |
| AdminProductList · AdminProductAdd · AdminProductDetails | `/admin/products` · `/new` · `/[id]` |
| AdminVendorProductList | `/admin/vendor-products?status=new|update|approved|denied` |
| AdminCustomerList · AdminCustomerReview | `/admin/customers` · `/admin/reviews` |
| AdminVendorList · AdminAddVendor | `/admin/vendors` · `/admin/vendors/new` |
| AdminEarningReports · AdminOrderReport · AdminProductReport · AdminProductStock | `/admin/reports/{earnings,orders,products,stock}` |

Not yet designed (nav items exist, pages don't): POS, refunds, categories/brands/attributes, wallet & loyalty, delivery partners, team & roles, support tickets (admin), banners/coupons/flash deals (admin), tax reports, settings. Follow existing patterns and ask before inventing new layouts.

## 12. Database — Prisma + PostgreSQL

`docs/DATABASE_ARCHITECTURE.md` is the source of truth (72 tables, 15 modules). §8 there has every column, type, nullability, default and constraint; §10 the relations and delete rules; §15 indexes; §23 integrity rules; §27 assumptions. **Build the Prisma schema from it — don't invent tables or columns.** If something must differ, change the doc in the same PR.

### 12.1 Setup facts

- Env: `DATABASE_URL` (pooled, used by the app) and `DIRECT_URL` (direct, used by migrations). Keep `.env.example` in sync; never commit `.env`.
- **Prisma 7.10**: URLs, migrations path and the seed command live in `prisma.config.ts` (Prisma 7 ignores a `"prisma"` key in `package.json`). The datasource block in `prisma/schema/base.prisma` has no URL. Generator `prisma-client` → `src/generated/prisma` (import from `@/generated/prisma/client`), driver adapter `@prisma/adapter-pg`.
- Postgres extensions required: `pgcrypto`, `citext`, `pg_trgm`. Enable them in the first migration (`CREATE EXTENSION IF NOT EXISTS …`) and, if supported by the installed Prisma version, declare them in the datasource (`extensions = [pgcrypto, citext, pg_trgm]`, preview feature `postgresqlExtensions` — done).
- `src/lib/db.ts` exports one `PrismaClient` (cached on `globalThis` in dev to survive HMR) with the soft-delete extension, plus `toPlain()` and the `Tx`/`DbClient` types. Import it only from server code (`import 'server-only'`).
- Scripts in `package.json`: `db:generate`, `db:migrate` (`prisma migrate dev`), `db:deploy` (`prisma migrate deploy`), `db:seed`, `db:studio`, `db:reset` (dev only), and `test:db` (integration tests in `scripts/*.test.ts`; needs `TEST_DATABASE_URL` pointing at a migrated + `SEED_DEMO=1` seeded DB whose name ends in `_test` or `_shadow`).

### 12.2 Naming & mapping conventions

| DB (doc) | Prisma | Example |
|---|---|---|
| table `snake_case` plural | model `PascalCase` singular + `@@map` | `model SubOrder { … @@map("sub_orders") }` |
| column `snake_case` | field `camelCase` + `@map` | `unitPrice Decimal @map("unit_price") @db.Decimal(12,2)` |
| `uuid` PK | `String @id @default(uuid(7)) @db.Uuid` — generated by the app; the column has no DB default (PG 17 lacks `uuidv7()`), so raw SQL inserts must supply the id | |
| `bigint identity` PK (ledger, events, audit) | `BigInt @id @default(autoincrement())` (`smallint` ids → `Int @db.SmallInt @default(autoincrement())`) | |
| human numbers (`order_number`, `product_number`, …) | `BigInt @unique @default(autoincrement())` or a sequence default via raw SQL | `#100196` starts at 100000 — set with `ALTER SEQUENCE` in migration SQL |
| `timestamptz` | `DateTime @db.Timestamptz(6)` | `createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)` |
| `updated_at` | `@updatedAt` | |
| `date` | `DateTime @db.Date` | `startsOn`, `expiresOn` |
| `NUMERIC(12,2)` / `(5,2)` / `(3,2)` | `Decimal @db.Decimal(p,s)` | money / rates / ratings |
| `citext` | `String @db.Citext` | emails, slugs, coupon codes |
| `varchar(n)` | `String @db.VarChar(n)` | keep the doc's lengths (meta title 60, description 160…) |
| `jsonb` | `Json @db.JsonB` | variant `options`, settings, audit diffs |
| `inet` | `String @db.Inet` | |
| `bytea` | `Bytes` | `tinEncrypted` |
| `tsvector` | `Unsupported("tsvector")?` + raw SQL generated column + GIN index | `products.search_vector` |
| enum-like `text` + CHECK | **Prisma `enum`** mapped to lower-case values with `@map`, `@@map("<name>")` | `enum SubOrderStatus { pending confirmed … @@map("sub_order_status") }` |
| junction table (composite PK) | explicit model with `@@id([a, b])` — no implicit M:N | `ProductTag`, `StoreFollower`, `RolePermission` |

Enums: the doc says "text + CHECK" for easier migration; with Prisma, **use native Prisma enums** (type-safe client) and keep value names identical to the doc. Adding a value is a safe migration; renaming/removing needs expand → contract.

Relations: always set `onDelete` explicitly to match doc §10 — `Restrict` for money tables (orders, sub_orders, payments, refunds, ledger_entries, payouts, invoices), `Cascade` for pure children, `SetNull` for actor/reference links. Name relations when a model links to the same table twice (e.g. `User` as `owner` and `approvedBy` on `Store`). Add `@@index` for every FK.

### 12.3 Schema file layout

Use Prisma's multi-file schema (`prisma/schema/` folder; check that the installed version supports it, otherwise one `schema.prisma` with the same section order).

```
prisma/schema/
  base.prisma          # generator, datasource
  enums.prisma         # all enums
  identity.prisma      # User, Role, Permission, RolePermission, UserRole, OauthAccount, Session, AuthToken, NotificationPreference, AccountRequest
  reference.prisma     # Country, PlatformSetting, TaxRate, ShippingMethod, Carrier
  files.prisma         # File
  stores.prisma        # Store, StoreTaxProfile, StorePayoutAccount, StoreFollower
  catalog.prisma       # Category, Brand, Product, ProductTranslation, ProductImage, ProductVariant, ProductSpecification, Tag, ProductTag, ProductSeo, ProductFile, ProductApprovalRequest, StockMovement
  merchandising.prisma # Banner, FlashDeal, FlashDealItem
  customer.prisma      # Address, WishlistItem, Cart, CartItem, CartStoreOption
  orders.prisma        # Order, OrderAddress, SubOrder, OrderItem, SubOrderStatusHistory, Shipment, ShipmentEvent, DeliveryPartner, Invoice, ReturnRequest, ReturnRequestItem
  finance.prisma       # Payment, SavedPaymentMethod, Refund, LedgerEntry, Payout
  promotions.prisma    # Coupon, CouponRedemption
  reviews.prisma       # ProductReview, ReviewReply, ReviewAttachment
  messaging.prisma     # Conversation, Message, MessageAttachment, SupportTicket, TicketMessage, TicketAttachment, Notification, NewsletterSubscriber
  system.prisma        # AuditLog, AiGenerationUsage
```

Build order (each step = one migration, app compiles after each): reference + identity + files → stores → catalog → customer/cart → orders → finance → promotions → reviews → messaging/notifications → system/audit → reporting views.

### 12.4 Example (pattern to copy)

```prisma
enum SubOrderStatus {
  pending
  confirmed
  processing
  shipped
  out_for_delivery
  delivered
  delivery_failed
  cancelled
  returned
  @@map("sub_order_status")
}

model SubOrder {
  id               String           @id @default(uuid(7)) @db.Uuid
  orderId          String           @map("order_id") @db.Uuid
  storeId          String           @map("store_id") @db.Uuid
  partNo           Int              @map("part_no") @db.SmallInt
  status           SubOrderStatus   @default(pending)
  subtotal         Decimal          @db.Decimal(12, 2)
  commissionRate   Decimal          @map("commission_rate") @db.Decimal(5, 2)
  commissionAmount Decimal          @map("commission_amount") @db.Decimal(12, 2)
  sellerNetAmount  Decimal          @map("seller_net_amount") @db.Decimal(12, 2)
  deliveredAt      DateTime?        @map("delivered_at") @db.Timestamptz(6)
  createdAt        DateTime         @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt        DateTime         @updatedAt @map("updated_at") @db.Timestamptz(6)

  order            Order            @relation(fields: [orderId], references: [id], onDelete: Restrict)
  store            Store            @relation(fields: [storeId], references: [id], onDelete: Restrict)
  items            OrderItem[]
  statusHistory    SubOrderStatusHistory[]

  @@unique([orderId, storeId])
  @@unique([orderId, partNo])
  @@index([storeId, status, createdAt(sort: Desc)])
  @@index([status, createdAt(sort: Desc)])
  @@map("sub_orders")
}
```

(Fields trimmed for brevity — the real model includes every column in doc §8.9.)

### 12.5 What Prisma can't express → raw SQL in the migration

Create the migration with `prisma migrate dev --create-only`, append SQL from `prisma/sql/`, then apply. Keep a comment in the schema next to each affected model pointing to the SQL.

- **CHECK constraints** (doc §8 "Constraints" + §23): amounts ≥ 0, `discount_value` ≤ 100 for percent, rating 1–5, `expires_on > starts_on`, varchar min lengths, stock ≥ 0.
- **Partial unique indexes**: one default address per user, one active cart per user, one default saved card, one pending approval request per product, live coupon code uniqueness (`WHERE deleted_at IS NULL`), single in-house store.
- **Generated columns**: `products.final_price`, `products.search_vector` (+ GIN), trigram GIN indexes (`pg_trgm`) on names/emails.
- **Sequences**: start `order_number` at 100000, `ticket_number` as `'TK-' || nextval(...)`.
- **Triggers**: max 4 ticket attachments, max 8 product images, `orders.grand_total = Σ sub_orders.total` (deferred), denormalised counters (or do counters in app transactions — pick one per counter and note it).
- **Partitioning** of `audit_logs` (monthly) and **materialized views** in schema `reporting` (`mv_daily_store_sales`, `mv_daily_product_sales`, `mv_payment_method_daily`, `mv_store_wallet`) — query them with `prisma.$queryRaw` / TypedSQL.
- **DB roles / RLS** (doc §21) — infra migration, not app code.

Never hand-edit an applied migration. If Prisma reports drift caused by raw SQL objects, keep them in the migration and don't let `migrate dev` drop them.

Drift rules learned while building (keep `prisma migrate diff --from-config-datasource --to-schema prisma/schema` empty):
- Prisma ignores CHECKs, triggers, functions, partial / expression indexes and views — those can live only in SQL.
- Prisma **does** diff GIN, trigram and plain indexes: declare them in the schema (`@@index([name(ops: raw("gin_trgm_ops"))], type: Gin, map: "idx_…")`).
- `NULLS NOT DISTINCT` uniques: declare `@@unique([...], map: "uq_…")` in the schema (gives typed compound lookups) and recreate the index with `NULLS NOT DISTINCT` in `prisma/sql/indexes.sql`.
- Generated columns: declare `@default(dbgenerated("<exact expression>"))` and delete the `ALTER COLUMN … SET DEFAULT` Prisma emits from the migration (Postgres rejects it).
- Sequence-backed defaults (`ticket_number`): `@default(dbgenerated("…nextval(…)"))`, with the sequence created first in the migration.
- Files: `sequences.sql`, `constraints.sql`, `indexes.sql`, `triggers.sql`, `reporting.sql`, `integrity.sql`. Doc §29 lists which migration contains each.

### 12.6 Query & mutation rules

- **Seller isolation:** every Seller Hub query filters by the session's `storeId`. Use a helper (`getStoreScope()` / a Prisma client extension) — never trust a `storeId` from the client.
- **Soft delete** (`deletedAt`) on users, stores, products, variants, categories, brands, addresses, coupons, reviews: default reads must add `deletedAt: null` (central client extension preferred). Deletes from the UI set `deletedAt`; hard deletes only in the account-deletion job.
- **Transactions (`prisma.$transaction`)** are mandatory for: checkout/place order (order + sub-orders + items + stock decrement + stock_movements + coupon redemptions + ledger entries + cart clear), product create/edit (product + children + approval request), approve/deny product (+ notification + audit log), sub-order status change (+ history + notification), refunds/payouts (+ ledger). Use `Serializable` or `SELECT … FOR UPDATE` (via `$queryRaw`) where stock or balances are decremented.
- **Snapshots:** order items and order addresses copy values at checkout; never join back to the live product/address to display a past order.
- **Ledger is append-only:** create `LedgerEntry` rows; only `status` and `payoutId` may be updated. Wallet and finance reports read from the ledger, never from ad-hoc sums of orders.
- **Audit:** every admin/seller write inserts an `AuditLog` row in the same transaction (actor, action, entity, before/after, secrets redacted).
- **Pagination:** keyset (`cursor` + `orderBy [createdAt desc, id desc]`) for big lists (orders, products, reviews); `skip/take` only for small admin tables. Count queries for "Showing 1–10 of N" via `prisma.x.count` with the same `where`.
- **Select only what the page needs** (`select`), never return `passwordHash`, `tinEncrypted`, token hashes or raw customer contact to sellers (mask in the query layer).
- **Webhooks** (Stripe) are idempotent on `stripePaymentIntentId` / `stripeRefundId` / `stripePayoutId` unique keys (`upsert`).
- Decimal values crossing to client components are serialised (string) — Prisma `Decimal` is not serialisable as a prop. Use `toPlain()` (`src/lib/plain.ts`).
- The soft-delete extension does not filter nested `include`/`select` relations, updates or deletes — add `where: { deletedAt: null }` there yourself.
- **Action pattern** (see `features/{checkout,products,orders,finance}`): a pure core function taking `(tx | db, actorIds…, input)` holds the logic and is what tests call; the `"use server"` action only resolves the session (`getStoreScope()`, `getAdminScope(permission)`, `getCustomerUserId()`), parses input with zod and wraps the core in `runAction()` (`src/lib/action.ts`) → `ActionResult`. Serializable transactions go through `serializable()` (`src/lib/tx.ts`, retries on 40001/40P01). Money maths uses `src/lib/money.ts`; ledger writes go through `postLedgerEntries()`; audit through `audit()`.

### 12.7 Seed (`prisma/seed.ts`)

Idempotent (`upsert`). Seeds: roles (`customer`, `vendor_owner`, `vendor_staff`, `admin`, `master_admin`), permissions + role_permissions (doc §14), countries (US, CA, GB, AU, DE, FR, JP + dial codes), shipping methods (`stoa_standard` 3–5 days), carriers, tax rate (8 %), platform settings (`commission_rate_default` 10, `free_delivery_threshold` 50, `cod_max_amount` 1000, `payout_delay_days` 7, `return_window_days` 30, `low_stock_threshold` 20, `ai_generations_per_month` 50), the in-house store **Stoa Essentials**, top-level categories, and one master admin from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (argon2id via `@node-rs/argon2`). Seed config lives in `prisma.config.ts`. Dev-only demo data (sellers like Marlow & Finch, products, orders) goes behind a `SEED_DEMO=1` flag.

### 12.8 Page → data mapping

Use doc §13 (all 52 pages → tables → operations) when wiring a page to real data. Each page's `queries.ts`/`actions.ts` should touch only the tables listed there; if a page needs more, update §13.

### 12.9 Open decisions (ask before implementing)

From doc §27: platform coupons (`store_id NULL`), deny-reason list, vendor staff role, tax provider (flat rate vs Stripe Tax), per-seller vs per-order note, timezone (assumed America/New_York), shipment entry UI for sellers, return/refund approval flow, delivery-partner incentive rules.
