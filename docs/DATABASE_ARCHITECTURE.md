# Stoa Marketplace — Database Architecture

Version 1.0 · 12 Dec 2026 · Source of truth: the 52 page files in this project (+ `handoff/PRD.md`, `handoff/CLAUDE.md` for routing/stack context).

Legend used throughout: **[C]** = confirmed by a page (field, column, filter or action visible in the UI). **[A]** = assumption, listed with its reason in §27.

---

## 1. Project Overview

Stoa is a multi-vendor marketplace ("One storefront for 12,400 independent sellers. One cart, one checkout, one delivery promise"). Three surfaces share one database:

| Surface | Pages | Users |
|---|---|---|
| Storefront + customer account (incl. Vendor Store, Vendor Register, Covet Home) | 21 | Guests, customers, applicants |
| Seller Hub | 14 | Vendor owners (and later staff) |
| Admin console | 14 | Stoa admins ("Master admin") |
| Shared / reference (Design System, ProductCard, Order Tracking Dashboard) | 3 | — |

Core business shape confirmed by the UI:

- One **order** per checkout, split into one **sub-order per seller** (`#100196` → `#100196-2`). Each sub-order ships, is tracked, cancelled, settled and paid out independently.
- Payments via **Stripe** (cards, Apple/Google Pay, Stripe Link) plus **cash on delivery** (≤ $1,000). Sellers are paid via **Stripe Connect**, 7 days after delivery, minus a **10 % commission**.
- **Stoa Essentials** is the in-house store; it is modelled as a normal store with `is_in_house = true` so every report can split "In-house" vs "Vendors".
- Seller products require **admin approval** (new and update requests); in-house products go live immediately.

## 2. Scope of Database Architecture

In scope: identity and RBAC, stores/vendors, catalog (3-level categories, brands, variants, translations, SEO, digital files), approvals, inventory, carts, checkout, orders/sub-orders, shipments and tracking, returns/refunds, payments, ledger/settlement/payouts, coupons, reviews, chat (Stoa Assist + seller), support tickets, notifications, files, merchandising blocks on Home, audit, reporting.

Out of scope (no page exists): delivery-partner app, loyalty/referrals, POS, admin CMS for banners/flash deals, admin roles UI. Tables are proposed for some of these only where a page *displays* the data (see §27).

## 3. Analysis of All 52 Web Pages

All 52 files were opened and their templates and logic classes inspected (labels, inputs, placeholders, table columns, filters, enums, sample data, validation messages).

**Inspection caveat:** `Covet Home.html` is a bundled (packed) single-file export. Its markup is compressed inside the bundle, so only its embedded logic strings were readable. Those strings are identical to `Home.dc.html` (hero slides, flash deal, featured, sellers), so it is treated as a duplicate of Home. No other page was inaccessible.

### 3.1 Storefront & customer (21)

| # | Page | Purpose | Data found |
|---|---|---|---|
| 1 | Home | Landing | Hero banners, flash deal + countdown, featured products, shop by category, featured deals, seller spotlight, top sellers, deal of the day, latest products, new arrivals, brands, newsletter signup, mega-menu categories, header search with category scope, mini-cart |
| 2 | Covet Home (bundle) | Offline copy of Home | Same as Home |
| 3 | Category Page | Product listing | Filters: product type, price min/max, categories/sub-categories with counts, brands, sellers (rating); sort; page size; quick-view modal |
| 4 | Product Detail | PDP | Images, seller, rating, review count, orders count, wishlisted count, price, compare price, discount, colour variants, qty, stock ("Only 7 left"), out-of-stock + expected restock date, ships-from city, description, specifications, key features, more from store, similar products |
| 5 | All Stores | Store directory | Store banner, logo, name, tagline, rating, reviews, city, categories, product count; filters store type (Top rated, New, Open now/Closed), categories, brands; sort (Recommended, Most products, Newest, Name) |
| 6 | Vendor Store | Single storefront | Banner, verified badge, rating, reviews, orders, followers, city, ships-within, on-Stoa-since, follow/unfollow, store categories, product filters |
| 7 | Cart | Cart | Items grouped by seller; select item/seller/all; qty; unit/compare price; per-seller delivery method; order note; free-delivery progress |
| 8 | Checkout | Shipping & billing | Contact name, phone (country code), email, address type, country, city, ZIP, address; "Create account" + password; billing same-as-shipping; summary (subtotal, shipping, product discount, tax 8 %, total) |
| 9 | Payment | Pay | Method (card / COD), card number, expiry, CVC, name, save card; COD "change for amount"; terms acceptance |
| 10 | Order Success | Confirmation | Order ID, sub-orders with ETA and seller totals, delivery address, payment, totals, invoice download; states: confirming, declined (`card_declined`) |
| 11 | Login | Customer sign-in | Email, password, forgot password, Google/Facebook |
| 12 | Register | Customer sign-up | Full name, email, password (strength), Google/Facebook |
| 13 | User Dashboard | Account / profile | First/last name, phone, email (verified), avatar, new password; recent orders; addresses; quick track; "Download my data", "Notification settings", "Delete account" |
| 14 | UserOrder | My orders | Tabs (In progress, Delivered, Cancelled & refunded), sort, per-order sellers, total, invoice |
| 15 | UserOrderDetails | Order detail | Order type (multi/single seller), payment status/method, delivery verification code, shipping/billing address, items (qty, price, discount, total), subtotal, coupon discount, tax, shipping; per seller: rating, reviews, products, carrier, tracking, courier; cancel package; submit review |
| 16 | UserTrackOrder | Tracking | Order/sub-order ID lookup, recent orders, shipment history timeline, carrier, tracking #, courier, ships from, package items, delivery address |
| 17 | UserWishlist | Wishlist | Saved products (any seller), brand, sort, add all in-stock to cart, price-drop/restock alerts |
| 18 | UserAddress | Address book | Label, contact name, phone, street, apt, city, state, ZIP, country, delivery instructions, default |
| 19 | UserChat | Inbox | Conversations: Stoa Assist (AI), seller (via hand-off), order updates (read-only); messages with photo/file attachments; search by seller/order/product |
| 20 | SupportTickit | Support tickets | Ticket ID `TK-20418`, subject, type (6 options), priority (4), related order & seller, description (≥20 chars), up to 4 image attachments, status tabs (Open, Resolved & closed), mark resolved, reopen |
| 21 | Vendor Register | Seller application | Email, phone, password, shop name, slug `stoa.market/s/…`, ships-from country, shop address, logo (1:1), banner (3:1), Stripe payouts, terms (10 % commission); 2 steps; "Application received" |

### 3.2 Seller Hub (14)

| # | Page | Purpose | Data found |
|---|---|---|---|
| 22 | Vendor Login | Sign-in | Email, password, remember 30 days, forgot password |
| 23 | Vendor Dashboard | KPIs | Order status counts; wallet (withdrawable, pending withdraw, total commission, already withdrawn, delivery charges earned, tax collected, gross sales); withdraw; next automatic payout; earnings chart (income, commission); most rated, top selling, top delivery partners |
| 24 | Vendor Product List | Catalog | Search, type, review status, price, stock, active toggle, barcode, preview, edit, delete |
| 25 | Vendor Add Product | Create listing | See §3.4 product form |
| 26 | Vendor Edit Product | Update listing | Same form; "Editing #401 · last saved"; resubmits for review |
| 27 | Vendor Order List | Orders | Status summary tabs, payment filter (Paid, Awaiting payment, Refunded), date filter, items count, total, invoice |
| 28 | Vendor Order Details | Sub-order | Items, subtotal, coupon discount, sales tax, shipping, commission (10 %), payout; payment method/ID; change status; shipping method; shipping & billing address; customer (orders from store, masked contact); verification code; edit items; print invoice |
| 29 | Vendor Order Report | Report | Totals, order statistics chart, payment-method chart, searchable table |
| 30 | Vendor Product Report | Report | Period, stock level filter, product statistics |
| 31 | Vendor Transaction Report | Report | Order transactions vs expense transactions; status (Paid out, On hold); expense type (coupon discount, refund, commission); borne by; customer; payment method (Card, Apple/Google Pay, Stripe Link); PDF/Excel export |
| 32 | Vendor Product Reviews | Reviews | Rating, comment, verified buyer, needs reply, public reply (AI draft), visible toggle |
| 33 | Vendor Coupon | Coupons | Type (Discount on purchase, Free delivery, First order), title, code (generate), customer (all/specific), limit per user, discount type (amount/%), max discount, min purchase, start/expire date, active, discount bearer, used count |
| 34 | Vendor Profile | Owner profile | First/last name (legal), phone, email (read-only), photo |
| 35 | Vendor Change Password | Security | New + confirm; signs out other devices; last changed |
(`Vendor Store` and `Vendor Register` use storefront chrome and are numbered in §3.1.)

### 3.3 Admin console (14)

| # | Page | Purpose | Data found |
|---|---|---|---|
| 36 | AdminDashboard | KPIs | Seller approvals count; order/statistics by period; admin wallet (in-house earning, commission, delivery charge, tax, pending); order & earning charts in-house vs vendors; user overview (customers, vendors, delivery partners); top customers, top delivery partners, popular stores, top products |
| 37 | AdminAllOrder | All orders | One row per sub-order; status tabs; filters store, payment (Paid, Authorized, Refunded), date; customer + phone; invoice; CSV |
| 38 | AdminOrderReport | Report | Total orders/amount, due to sellers, settled; per order: product discount, coupon discount, shipping, tax, commission, return amount, settlement (Settled, Due, In progress) |
| 39 | AdminEarningReports | Report | In-house earning, commission, shipping, delivery-partner incentive, discount given, VAT, refunds, total; by seller: sales, commission paid, net payout; payments by method |
| 40 | AdminProductReport | Report | Products listed per month; per product: price, times wishlisted, units sold, stock, amount sold, discount given |
| 41 | AdminProductStock | Report | Seller, category, sort; current stock, status (In/Low/Out), last stock update |
| 42 | AdminProductList | In-house catalog | Category, type, stock filters; featured, active, barcode, edit, delete |
| 43 | AdminProductAdd | In-house create/edit | Same form as vendor (no review needed) |
| 44 | AdminProductDetails | Approval request | Request #190, submitted by store, approve/deny with reason + note to seller, undo; product facts, specs, SEO, meta image, video, reviews |
| 45 | AdminVendorProductList | Seller catalog | Tabs: New requests, Update requests, Approved, Denied; seller/type/stock filters; featured, live |
| 46 | AdminVendorList | Sellers | Shop, category, vendor, contact, status, on vacation, products, orders, joined; sort |
| 47 | AdminAddVendor | Create seller | First/last name, phone, vendor image; email, password; shop name, address (≤100), logo (1:1), cover (4:1); TIN, TIN expiry, TIN certificate; sends sign-in link |
| 48 | AdminCustomerList | Customers | Filters ordered-after, joined-after, status, sort, limit; orders, total spent, allow/block, delete (keeps orders) |
| 49 | AdminCustomerReview | Reviews | Store, rating, visibility filters; attachments; replies (seller / Stoa admin, multiple) |

### 3.4 Shared / reference (3)

| # | Page | Purpose | Data |
|---|---|---|---|
| 50 | Design System | Token & component reference | Uses Home sample data; no own persistence |
| 51 | ProductCard | Reusable card | Name, seller, price, rating (count), "claimed" % (flash-deal progress), wishlist, add-to-cart |
| 52 | Order Tracking Dashboard | Fulfilment ops prototype ("Waypoint", East DC) | Orders with status (processing, delayed, delivered, returned), carrier, ETA, items, tracking history events with location, bulk mark shipped/delivered, print labels |

**Product form (pages 25, 26, 43):** listing language (EN/AR/BN/HI) for name + rich-text description; thumbnail; product type (Physical/Digital); category → sub → sub-sub; brand; SKU (generate); unit (pc, set, pair, kg, g, m); delivery type (Ready product / After sale — digital); search tags; unit price; minimum order qty; current stock; discount (flat/percent) → "Shoppers pay"; shipping cost + "multiply by quantity" (per item / once per order); variations (colour, size → price, SKU, stock); digital file upload (scanned); up to 8 additional images; preview file (PDF/MP4/MP3 ≤10 MB); YouTube embed; SEO (meta title ≤60, description ≤160, meta image 2:1, robots: index/noindex, nofollow, noarchive, noimageindex, nosnippet, max-snippet, max-video-preview, max-image-preview Large/Standard/None); "AI generations left".

## 4. Application Module Identification

| Module | Pages | Core tables |
|---|---|---|
| M1 Identity & access | 11, 12, 13, 22, 34, 35, 47, 48 | users, roles, permissions, user_roles, role_permissions, oauth_accounts, sessions, auth_tokens |
| M2 Stores & vendors | 5, 6, 21, 46, 47 | stores, store_tax_profiles, store_payout_accounts, store_followers |
| M3 Catalog | 3, 4, 24–26, 42–45 | categories, brands, products + child tables |
| M4 Approvals & inventory | 41, 44, 45 | product_approval_requests, stock_movements |
| M5 Merchandising | 1, 2, 51 | banners, flash_deals, flash_deal_items |
| M6 Customer account | 13, 17, 18 | addresses, wishlist_items, notification_preferences, account_requests |
| M7 Cart & checkout | 7, 8, 9 | carts, cart_items, cart_store_options |
| M8 Orders & fulfilment | 10, 14–16, 27, 28, 37, 52 | orders, order_addresses, sub_orders, order_items, sub_order_status_history, shipments, shipment_events, carriers, delivery_partners, invoices, return_requests |
| M9 Payments & finance | 9, 23, 28, 31, 36, 38, 39 | payments, saved_payment_methods, refunds, ledger_entries, payouts |
| M10 Promotions | 33, 15, 28 | coupons, coupon_redemptions |
| M11 Reviews | 15, 32, 44, 49 | product_reviews, review_replies, review_attachments |
| M12 Messaging & support | 19, 20 | conversations, messages, message_attachments, support_tickets, ticket_messages, ticket_attachments |
| M13 Notifications | all headers, 13 | notifications, notification_preferences, newsletter_subscribers |
| M14 Files | all uploads | files |
| M15 Audit & system | all admin writes | audit_logs, platform_settings, countries, tax_rates, shipping_methods, ai_generation_usage |
| M16 Reporting | 23, 29–31, 36, 38–41 | views / materialized views over M8–M11 |

## 5. Complete Entity List (72 tables)

| # | Table | Module | Purpose |
|---|---|---|---|
| 1 | users | M1 | Every person: customer, vendor owner/staff, admin |
| 2 | roles | M1 | Role catalogue |
| 3 | permissions | M1 | Permission catalogue (`module.action`) |
| 4 | role_permissions | M1 | M:N roles ↔ permissions |
| 5 | user_roles | M1 | M:N users ↔ roles, optionally scoped to a store |
| 6 | oauth_accounts | M1 | Google / Facebook sign-in links |
| 7 | sessions | M1 | Refresh tokens / remember-me sessions |
| 8 | auth_tokens | M1 | Password reset, email verify, vendor invite link |
| 9 | notification_preferences | M6 | Per-user channel/event opt-ins |
| 10 | account_requests | M6 | "Download my data" / "Delete account" |
| 11 | countries | M15 | Country + dial-code dropdowns |
| 12 | platform_settings | M15 | Commission %, thresholds, delays (key/value) |
| 13 | tax_rates | M15 | Tax rate by region (8 % shown) |
| 14 | shipping_methods | M15 | "Stoa Standard (3–5 days)" etc. |
| 15 | carriers | M8 | Carrier names + tracking URL templates |
| 16 | files | M14 | Every uploaded binary |
| 17 | stores | M2 | Seller storefronts incl. in-house |
| 18 | store_tax_profiles | M2 | TIN, expiry, certificate (1:1) |
| 19 | store_payout_accounts | M2 | Stripe Connect account (1:1) |
| 20 | store_followers | M2 | M:N users ↔ stores |
| 21 | categories | M3 | 3-level category tree |
| 22 | brands | M3 | Brand master |
| 23 | products | M3 | Product listing |
| 24 | product_translations | M3 | Name/description per locale |
| 25 | product_images | M3 | Gallery (≤8 + thumbnail on product) |
| 26 | product_variants | M3 | Colour/size combinations with price, SKU, stock |
| 27 | product_specifications | M3 | Key/value spec rows |
| 28 | tags | M3 | Search tag master |
| 29 | product_tags | M3 | M:N products ↔ tags |
| 30 | product_seo | M3 | Meta + robots (1:1) |
| 31 | product_files | M3 | Digital deliverable + preview file |
| 32 | product_approval_requests | M4 | New / update requests and decisions |
| 33 | stock_movements | M4 | Inventory ledger |
| 34 | banners | M5 | Hero/promo banners |
| 35 | flash_deals | M5 | Time-boxed deal events |
| 36 | flash_deal_items | M5 | Products in a deal + claimed qty |
| 37 | addresses | M6 | Customer address book |
| 38 | wishlist_items | M6 | Saved products |
| 39 | carts | M7 | One active cart per user/session |
| 40 | cart_items | M7 | Lines with select flag |
| 41 | cart_store_options | M7 | Per-seller delivery method choice |
| 42 | orders | M8 | Checkout-level order |
| 43 | order_addresses | M8 | Shipping/billing snapshot |
| 44 | sub_orders | M8 | Per-seller package |
| 45 | order_items | M8 | Line items (snapshotted) |
| 46 | sub_order_status_history | M8 | Status timeline |
| 47 | shipments | M8 | Carrier, tracking, courier |
| 48 | shipment_events | M8 | Tracking timeline events |
| 49 | delivery_partners | M8 | Couriers ranked on dashboards |
| 50 | invoices | M8 | Customer and seller invoices |
| 51 | return_requests | M8 | Returns (30-day policy) |
| 52 | return_request_items | M8 | Items in a return |
| 53 | payments | M9 | Stripe PaymentIntent / COD collection |
| 54 | saved_payment_methods | M9 | "Save this card" |
| 55 | refunds | M9 | Refunds per sub-order |
| 56 | ledger_entries | M9 | Double-entry-style money movements for settlement & reports |
| 57 | payouts | M9 | Stripe Connect payouts / withdrawals |
| 58 | coupons | M10 | Seller (and platform) coupons |
| 59 | coupon_redemptions | M10 | Coupon usage |
| 60 | product_reviews | M11 | Ratings + comments |
| 61 | review_replies | M11 | Seller / Stoa replies |
| 62 | review_attachments | M11 | Review photos/files |
| 63 | conversations | M12 | Inbox threads |
| 64 | messages | M12 | Thread messages |
| 65 | message_attachments | M12 | Message files |
| 66 | support_tickets | M12 | Tickets |
| 67 | ticket_messages | M12 | Ticket replies |
| 68 | ticket_attachments | M12 | Ticket images (≤4) |
| 69 | notifications | M13 | In-app bell |
| 70 | newsletter_subscribers | M13 | Footer newsletter |
| 71 | audit_logs | M15 | Who changed what |
| 72 | ai_generation_usage | M15 | "AI generations left" quota |


## 6. Database Technology Recommendation

**PostgreSQL 16+** (managed: Neon, Supabase, RDS or Cloud SQL), accessed from Next.js via **Prisma** or **Drizzle**.

Why:
- Money and multi-party settlement need strict ACID transactions, `NUMERIC`, `CHECK` constraints and deferred FKs — Postgres excels.
- `JSONB` fits variant option maps, settings and audit diffs without abandoning relational integrity.
- Built-in full-text search (`tsvector` + GIN) and `pg_trgm` cover header search, "search by name/email/phone", brand/seller filter search until volume justifies Meilisearch/Typesense/Algolia.
- Partial indexes (one default address, one active cart), generated columns (final price), table partitioning (audit, events) and materialized views (reports).
- Row-Level Security available for defence-in-depth on seller data isolation ("You only see your items").
- Extensions: `pgcrypto` (UUIDs, encryption helpers), `citext` (case-insensitive email), `pg_trgm`.

Supporting services (not tables): Stripe (source of truth for card data and Connect balances), object storage (S3/R2) for files, Redis for cart/session cache and rate limits, a queue (e.g. Inngest/BullMQ) for emails, notifications and report refreshes.

## 7. Database Naming Conventions

| Item | Convention | Example |
|---|---|---|
| Schema | `public` for app and logs; `reporting` for views (a separate `audit` schema is deferred — see §29) | `reporting.mv_daily_store_sales` |
| Tables | snake_case, plural nouns; junctions `a_b` plural | `product_tags`, `store_followers` |
| Columns | snake_case, singular | `unit_price`, `store_id` |
| PK | `id` | |
| FK | `<singular_table>_id` | `sub_order_id` |
| Booleans | `is_`/`has_` prefix | `is_default`, `is_in_house` |
| Timestamps | `_at` (`timestamptz`) | `placed_at`, `deleted_at` |
| Dates | `_on` / `_date` (`date`) | `starts_on`, `tin_expiry_date` |
| Money | `NUMERIC(12,2)`, `_amount` / `_total` / `_price` | `grand_total` |
| Enums | Native PostgreSQL enums named after the concept (Prisma enums, CLAUDE.md §12.2); values exactly as the `IN (...)` lists in §8. Adding a value is a safe migration; renaming/removing needs expand → contract | `sub_order_status` |
| Indexes | Prisma-managed: Prisma defaults (`<table>_<cols>_idx`, `<table>_<cols>_key`, `<table>_<col>_fkey`). Raw SQL / named: `idx_<table>__<what>`, `uq_…`, `ck_…` | `idx_products__category_browse` |
| Human numbers | `<entity>_number` | `order_number`, `ticket_number` |

## 8. Complete Database Table Definitions

Common columns, only where listed: `created_at timestamptz NOT NULL DEFAULT now()`, `updated_at timestamptz NOT NULL DEFAULT now()` (maintained by Prisma `@updatedAt`, not a trigger — §29), `deleted_at timestamptz NULL` (soft delete), `created_by` / `updated_by uuid NULL FK→users.id ON DELETE SET NULL`. Written below as **std**, **std+soft**, **std+actor**.

All `id` columns: `uuid PK`, UUIDv7 generated by the app (Prisma `uuid(7)`; PostgreSQL 17 has no `uuidv7()`, so there is no database default — raw SQL inserts must supply the id) unless stated. Key column: PK, FK→table, UQ (unique). Null: N = NOT NULL.

### 8.1 Identity & access

**users** — std+soft
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | uuid | PK | N | uuidv7() | | |
| email | citext | UQ | N | | valid email | Sign-in email [C] |
| password_hash | text | | Y | | argon2id | Null for OAuth-only users |
| first_name | varchar(80) | | Y | | | [C] profile, vendor, checkout |
| last_name | varchar(80) | | Y | | | [C] |
| display_name | varchar(160) | | Y | | | From "Full name" on Register [C] |
| phone_country_code | varchar(5) | | Y | | `^\+\d{1,4}$` | [C] |
| phone | varchar(20) | | Y | | | [C] |
| avatar_file_id | uuid | FK→files | Y | | SET NULL | Profile / vendor image [C] |
| status | text | | N | 'active' | IN (active, blocked, pending, deactivated) | Admin "Allow account" toggle [C] |
| email_verified_at | timestamptz | | Y | | | "Verified" badge [C] |
| password_changed_at | timestamptz | | Y | | | "Last changed 4 months ago" [C] |
| last_login_at | timestamptz | | Y | | | |
| stripe_customer_id | varchar(64) | UQ | Y | | | Saved cards |
| locale | varchar(8) | | N | 'en' | | |
| marketing_opt_in | boolean | | N | false | | |

**roles** — std
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | smallint | PK | N | identity | | |
| key | varchar(40) | UQ | N | | | `customer`, `vendor_owner`, `vendor_staff`, `admin`, `master_admin` |
| name | varchar(80) | | N | | | |
| scope | text | | N | | IN (platform, store) | Store-scoped roles need `store_id` on user_roles |

**permissions** — std
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | smallint | PK | N | identity | | |
| key | varchar(80) | UQ | N | | | e.g. `orders.read`, `products.approve` |
| module | varchar(40) | | N | | | |
| description | text | | Y | | | |

**role_permissions**
| Column | Type | Key | Null | Description |
|---|---|---|---|---|
| role_id | smallint | PK, FK→roles CASCADE | N | |
| permission_id | smallint | PK, FK→permissions CASCADE | N | |

**user_roles**
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | uuid | PK | N | | | |
| user_id | uuid | FK→users CASCADE | N | | | |
| role_id | smallint | FK→roles RESTRICT | N | | | |
| store_id | uuid | FK→stores CASCADE | Y | | required when role.scope=store | Seller staff scoping |
| granted_by | uuid | FK→users SET NULL | Y | | | |
| created_at | timestamptz | | N | now() | UQ(user_id, role_id, store_id) NULLS NOT DISTINCT | |

**oauth_accounts** — std
| Column | Type | Key | Null | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | PK | N | | |
| user_id | uuid | FK→users CASCADE | N | | |
| provider | text | | N | IN (google, facebook) | [C] Login/Register |
| provider_user_id | varchar(191) | | N | UQ(provider, provider_user_id) | |
| email | citext | | Y | | |

**sessions**
| Column | Type | Key | Null | Default | Description |
|---|---|---|---|---|---|
| id | uuid | PK | N | | |
| user_id | uuid | FK→users CASCADE | N | | |
| refresh_token_hash | char(64) | UQ | N | | SHA-256 of token |
| surface | text | | N | | IN (storefront, seller_hub, admin) |
| remember_me | boolean | | N | false | "Remember me for 30 days" [C] |
| ip_address | inet | | Y | | |
| user_agent | text | | Y | | |
| expires_at | timestamptz | | N | | |
| revoked_at | timestamptz | | Y | | Password change revokes others [C] |
| created_at | timestamptz | | N | now() | |

**auth_tokens**
| Column | Type | Key | Null | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | PK | N | | |
| user_id | uuid | FK→users CASCADE | N | | |
| purpose | text | | N | IN (password_reset, email_verify, vendor_invite, email_change) | Vendor invite = admin-created vendor sign-in link [C] |
| token_hash | char(64) | UQ | N | | |
| expires_at | timestamptz | | N | | |
| used_at | timestamptz | | Y | | |
| created_at | timestamptz | | N | | |

**notification_preferences** — std
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| user_id | uuid | PK, FK→users CASCADE | N | | | |
| event_type | varchar(60) | PK | N | | | `order_status`, `price_drop`, `back_in_stock`, `ticket_reply`, `newsletter` |
| channel | text | PK | N | | IN (email, in_app, sms, push) | |
| is_enabled | boolean | | N | true | | [C] "Notification settings" |

**account_requests** — std
| Column | Type | Key | Null | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | PK | N | | |
| user_id | uuid | FK→users SET NULL | Y | | |
| type | text | | N | IN (data_export, account_deletion) | [C] User Dashboard |
| status | text | | N | IN (requested, processing, completed, rejected) | |
| export_file_id | uuid | FK→files | Y | | |
| completed_at | timestamptz | | Y | | |

### 8.2 Reference & configuration

**countries**
| Column | Type | Key | Null | Description |
|---|---|---|---|---|
| iso2 | char(2) | PK | N | `US` |
| name | varchar(80) | | N | |
| dial_code | varchar(5) | | N | `+1` [C] country-code selects |
| is_shipping_enabled | boolean | | N | Checkout list (US, CA, GB, AU, DE, FR, JP) [C] |

**platform_settings** — std+actor
| Column | Type | Key | Null | Description |
|---|---|---|---|---|
| key | varchar(80) | PK | N | `commission_rate_default` (10), `free_delivery_threshold` (50), `cod_max_amount` (1000), `payout_delay_days` (7), `return_window_days` (30), `low_stock_threshold` (20), `ai_generations_per_month` |
| value | jsonb | | N | |
| description | text | | Y | |

**tax_rates** — std
| Column | Type | Key | Null | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | PK | N | | |
| country_iso2 | char(2) | FK→countries | N | | |
| region_code | varchar(10) | | Y | | State/province |
| rate_percent | numeric(5,3) | | N | 0–100 | "Estimated tax (8%)" [C] |
| is_active | boolean | | N | | UQ(country, region) where active |

**shipping_methods** — std
| Column | Type | Key | Null | Description |
|---|---|---|---|---|
| id | uuid | PK | N | |
| code | varchar(40) | UQ | N | `stoa_standard`, `express` |
| name | varchar(80) | | N | "Stoa Standard (3–5 days)" [C] |
| min_days / max_days | smallint | | N | ETA calculation |
| base_fee | numeric(12,2) | | N | |
| is_active | boolean | | N | |

**carriers** — std
| Column | Type | Key | Null | Description |
|---|---|---|---|---|
| id | uuid | PK | N | |
| name | varchar(80) | UQ | N | UPS, USPS, FedEx, DHL [C] |
| tracking_url_template | text | | Y | `https://…/{tracking}` |

### 8.3 Files

**files** — std
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | uuid | PK | N | | | |
| uploaded_by | uuid | FK→users SET NULL | Y | | | |
| store_id | uuid | FK→stores SET NULL | Y | | | Ownership for seller files |
| purpose | text | | N | | IN (avatar, store_logo, store_cover, tin_certificate, product_thumbnail, product_image, product_meta_image, product_deliverable, product_preview, variant_image, review_attachment, message_attachment, ticket_attachment, invoice, export, banner) | |
| storage_key | text | UQ | N | | | Object-store key |
| original_name | varchar(255) | | N | | | "mf-planner-2027.zip" [C] |
| mime_type | varchar(100) | | N | | allow-list per purpose | |
| size_bytes | bigint | | N | | ≤ 1 MB images, ≤ 10 MB previews [C] | |
| width / height | integer | | Y | | | Ratio checks 1:1, 4:1, 3:1, 2:1 [C] |
| checksum_sha256 | char(64) | | N | | | Dedup |
| visibility | text | | N | 'private' | IN (public, private) | Deliverables & TIN docs private |
| scan_status | text | | N | 'pending' | IN (pending, clean, infected) | "Stoa scans every file" [C] |

### 8.4 Stores & vendors

**stores** — std+soft+actor
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | uuid | PK | N | | | |
| owner_user_id | uuid | FK→users RESTRICT | N | | | Vendor owner [C] |
| name | varchar(120) | | N | | | Shop name [C] |
| slug | citext | UQ | N | | `^[a-z0-9-]{3,60}$` | `stoa.market/s/…` [C] |
| tagline | varchar(160) | | Y | | | [C] All Stores |
| description | text | | Y | | | |
| primary_category_id | uuid | FK→categories SET NULL | Y | | | Admin vendor list "category" [C] |
| address_line | varchar(100) | | N | | ≤100 chars [C] | |
| city | varchar(80) | | Y | | | [C] |
| region | varchar(80) | | Y | | | |
| postal_code | varchar(20) | | Y | | | |
| country_iso2 | char(2) | FK→countries | N | | | "Ships from" [C] |
| contact_email | citext | | Y | | | |
| contact_phone | varchar(24) | | Y | | | Masked on order page [C] |
| logo_file_id | uuid | FK→files SET NULL | Y | | | 1:1 [C] |
| cover_file_id | uuid | FK→files SET NULL | Y | | | 4:1 admin / 3:1 register [C] |
| is_in_house | boolean | | N | false | partial UQ where true | Stoa Essentials [C] |
| status | text | | N | 'pending' | IN (pending, active, suspended, rejected) | Approvals [C] |
| is_on_vacation | boolean | | N | false | | "On vacation" / "Closed" [C] |
| handling_days | smallint | | N | 1 | | "Ships within 1 business day" [C] |
| commission_rate | numeric(5,2) | | Y | | 0–100 | Null → platform default 10 % [C] |
| is_verified | boolean | | N | false | | "Verified seller" [C] |
| approved_by | uuid | FK→users SET NULL | Y | | | |
| approved_at | timestamptz | | Y | | | "On Stoa since 2019" |
| terms_accepted_at | timestamptz | | Y | | | Register checkbox [C] |
| rating_avg | numeric(3,2) | | N | 0 | 0–5 | Denormalised [C] |
| rating_count | integer | | N | 0 | | |
| product_count | integer | | N | 0 | | |
| order_count | integer | | N | 0 | | |
| follower_count | integer | | N | 0 | | |

**store_tax_profiles** — std (1:1 stores)
| Column | Type | Key | Null | Description |
|---|---|---|---|---|
| store_id | uuid | PK, FK→stores CASCADE | N | |
| tin_encrypted | bytea | | Y | Encrypted TIN [C] |
| tin_last4 | char(4) | | Y | Display only |
| tin_expiry_date | date | | Y | [C] |
| certificate_file_id | uuid | FK→files SET NULL | Y | PDF/DOC/JPG ≤1 MB [C] |
| verified_at | timestamptz | | Y | Stripe identity / 1099-K |

**store_payout_accounts** — std (1:1 stores)
| Column | Type | Key | Null | Description |
|---|---|---|---|---|
| store_id | uuid | PK, FK→stores CASCADE | N | |
| stripe_account_id | varchar(64) | UQ | N | `acct_…` |
| charges_enabled | boolean | | N | |
| payouts_enabled | boolean | | N | |
| details_submitted | boolean | | N | |
| bank_last4 | char(4) | | Y | "Stripe •••• 4821" [C] |
| payout_schedule | text | | N | IN (automatic_weekly, manual) — "Next automatic payout Mon" [C] |

**store_followers**
| Column | Type | Key | Null | Description |
|---|---|---|---|---|
| store_id | uuid | PK, FK→stores CASCADE | N | |
| user_id | uuid | PK, FK→users CASCADE | N | |
| created_at | timestamptz | | N | "Follow store" [C] |

### 8.5 Catalog

**categories** — std+soft
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | uuid | PK | N | | | |
| parent_id | uuid | FK→categories RESTRICT | Y | | | Tree |
| level | smallint | | N | | IN (1,2,3) | Category / sub / sub-sub [C] |
| name | varchar(80) | | N | | UQ(parent_id, name) | |
| slug | citext | UQ | N | | | |
| icon | varchar(40) | | Y | | | Mega menu icons [C] |
| image_file_id | uuid | FK→files | Y | | | "Shop by category" tiles |
| sort_order | integer | | N | 0 | | |
| is_active | boolean | | N | true | | |
| path | text | | N | | | Materialised path `/men/watches` for subtree queries |

**brands** — std+soft
| Column | Type | Key | Null | Description |
|---|---|---|---|---|
| id | uuid | PK | N | |
| name | varchar(80) | UQ | N | [C] |
| slug | citext | UQ | N | |
| logo_file_id | uuid | FK→files | Y | Brands strip on Home [C] |
| store_id | uuid | FK→stores SET NULL | Y | Seller-own brands ("Marlow & Finch Studio") |
| is_active | boolean | | N | |

**products** — std+soft+actor
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | uuid | PK | N | | | |
| product_number | bigint | UQ | N | identity | | "#401" [C] |
| store_id | uuid | FK→stores RESTRICT | N | | | Seller [C] |
| product_type | text | | N | | IN (physical, digital) | [C] |
| name | varchar(200) | | N | | | Default-locale name (EN) [C] |
| slug | citext | | N | | UQ(store_id, slug) | |
| description | text | | N | | sanitized HTML | Rich text [C] |
| category_id | uuid | FK→categories RESTRICT | N | | | Deepest selected level [C] |
| brand_id | uuid | FK→brands SET NULL | Y | | | Null = Unbranded [C] |
| sku | varchar(64) | | N | | UQ(store_id, sku) | [C] |
| unit | text | | N | 'pc' | IN (pc, set, pair, kg, g, m) | [C] |
| delivery_type | text | | Y | | IN (ready, after_sale); required when digital | [C] |
| unit_price | numeric(12,2) | | N | | > 0 | [C] |
| discount_type | text | | Y | | IN (flat, percent) | [C] |
| discount_value | numeric(12,2) | | N | 0 | ≥0; percent ≤100; flat < unit_price | [C] |
| final_price | numeric(12,2) | | Y | GENERATED | | "Shoppers pay" [C]. `GENERATED ALWAYS … STORED`; nullable column but never null (computed from NOT NULL inputs) |
| min_order_qty | integer | | N | 1 | ≥1 | [C] |
| stock_qty | integer | | N | 0 | ≥0 | Sum of variants when variants exist [C] |
| low_stock_threshold | integer | | N | 20 | | "Low stock (under 20)" [C] |
| stock_updated_at | timestamptz | | Y | | | "Last stock update" [C] |
| restock_expected_on | date | | Y | | | "expects a restock around Dec 18" [C] |
| shipping_cost | numeric(12,2) | | Y | | ≥0; required physical | [C] |
| shipping_per_item | boolean | | N | false | | "Multiply shipping by quantity" [C] |
| thumbnail_file_id | uuid | FK→files RESTRICT | N | | | [C] |
| video_url | text | | Y | | YouTube embed regex | [C] |
| approval_status | text | | N | 'draft' | IN (draft, pending, approved, denied) | [C] |
| is_active | boolean | | N | true | | "Active / Live" toggle [C] |
| is_featured | boolean | | N | false | | "Show as featured on homepage" [C] |
| published_at | timestamptz | | Y | | | |
| rating_avg | numeric(3,2) | | N | 0 | | [C] |
| review_count | integer | | N | 0 | | [C] |
| order_count | integer | | N | 0 | | "4.0k orders" [C] |
| units_sold | integer | | N | 0 | | [C] reports |
| wishlist_count | integer | | N | 0 | | "Times wishlisted" [C] |
| search_vector | tsvector | | Y | GENERATED | | name (A) + sku (B) + description without HTML (C). Generated columns can't read `tags`/`brands`; see §29 |

**product_translations** — std
| Column | Type | Key | Null | Constraints | Description |
|---|---|---|---|---|---|
| product_id | uuid | PK, FK→products CASCADE | N | | |
| locale | enum `locale` | PK | N | en, ar, bn, hi | Listing language [C] |
| name | varchar(200) | | N | | |
| description | text | | N | | |

**product_images**
| Column | Type | Key | Null | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | PK | N | | |
| product_id | uuid | FK→products CASCADE | N | | |
| file_id | uuid | FK→files RESTRICT | N | | |
| sort_order | smallint | | N | 0–7 (max 8) [C] | |
| alt_text | varchar(160) | | Y | | |

**product_variants** — std+soft
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | uuid | PK | N | | | |
| product_id | uuid | FK→products CASCADE | N | | | |
| options | jsonb | | N | | e.g. `{"color":"Sage","size":"M"}`; UQ(product_id, options) | [C] Colour/Size |
| label | varchar(120) | | N | | | "Sage / M" |
| sku | varchar(64) | | N | | UQ(product_id, sku) | [C] |
| price | numeric(12,2) | | N | | >0 | [C] |
| stock_qty | integer | | N | 0 | ≥0 | [C] |
| image_file_id | uuid | FK→files | Y | | | Colour swatch image |
| is_active | boolean | | N | true | | |

**product_specifications**
| Column | Type | Key | Null | Description |
|---|---|---|---|---|
| id | uuid | PK | N | |
| product_id | uuid | FK→products CASCADE | N | |
| spec_key | varchar(80) | | N | "Display", "Battery" [C] |
| spec_value | text | | N | |
| group_name | varchar(40) | | Y | `specification` / `key_feature` [C] |
| sort_order | smallint | | N | |

**tags** — id uuid PK; name citext UQ N (lower-case tag) [C]
**product_tags** — product_id PK FK→products CASCADE; tag_id PK FK→tags CASCADE

**product_seo** — std (1:1 products)
| Column | Type | Null | Default | Constraints | Description |
|---|---|---|---|---|---|
| product_id | uuid PK FK→products CASCADE | N | | | |
| meta_title | varchar(60) | Y | | ≤60 [C] | |
| meta_description | varchar(160) | Y | | ≤160 [C] | |
| meta_image_file_id | uuid FK→files | Y | | 2:1 [C] | |
| robots_index | boolean | N | true | | Index / No index [C] |
| robots_follow | boolean | N | true | | No follow [C] |
| no_archive | boolean | N | false | | [C] |
| no_image_index | boolean | N | false | | [C] |
| no_snippet | boolean | N | false | | [C] |
| max_snippet | integer | Y | | ≥ -1 | [C] |
| max_video_preview | integer | Y | | ≥ -1 | [C] |
| max_image_preview | text | N | 'large' | IN (large, standard, none) | [C] |

**product_files** — std
| Column | Type | Key | Null | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | PK | N | | |
| product_id | uuid | FK→products CASCADE | N | | |
| file_id | uuid | FK→files RESTRICT | N | | |
| kind | text | | N | IN (deliverable, preview); UQ(product_id, kind) | Digital file + sample [C] |

**product_approval_requests** — std
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | uuid | PK | N | | | |
| request_number | bigint | UQ | N | identity | | "Request #190" [C] |
| product_id | uuid | FK→products CASCADE | N | | | |
| store_id | uuid | FK→stores CASCADE | N | | | |
| request_type | text | | N | | IN (new, update) | Tabs [C] |
| status | text | | N | 'pending' | IN (pending, approved, denied, withdrawn) | [C] |
| changes | jsonb | | Y | | | Proposed diff for update requests |
| submitted_by | uuid | FK→users SET NULL | Y | | | |
| submitted_at | timestamptz | | N | now() | | |
| decided_by | uuid | FK→users SET NULL | Y | | | |
| decided_at | timestamptz | | Y | | | |
| deny_reason | text | | Y | | IN (policy, images, description, pricing, category, other) [A] | [C] "Reason" select |
| note_to_seller | text | | Y | | | [C] |
| | | | | | partial UQ(product_id) WHERE status='pending' | One open request per product |

**stock_movements**
| Column | Type | Key | Null | Constraints | Description |
|---|---|---|---|---|---|
| id | bigint | PK identity | N | | |
| product_id | uuid | FK→products CASCADE | N | | |
| variant_id | uuid | FK→product_variants CASCADE | Y | | |
| delta_qty | integer | | N | ≠0 | |
| reason | text | | N | IN (manual_set, order_placed, order_cancelled, return_restock, adjustment) | |
| sub_order_id | uuid | FK→sub_orders SET NULL | Y | | |
| balance_after | integer | | N | ≥0 | |
| created_by | uuid | FK→users SET NULL | Y | | |
| created_at | timestamptz | | N | | |

### 8.6 Merchandising (Home)

**banners** — std+actor
| Column | Type | Null | Description |
|---|---|---|---|
| id | uuid PK | N | |
| placement | text | N | IN (hero, promo_tile, seller_spotlight) [C] |
| title / subtitle | varchar(120)/varchar(200) | N/Y | "Winter Audio Week" [C] |
| cta_label / cta_url | varchar(40)/text | Y | "Shop audio" |
| image_file_id | uuid FK→files | N | |
| store_id | uuid FK→stores | Y | Seller spotlight |
| starts_at / ends_at | timestamptz | Y | |
| sort_order | smallint | N | |
| is_active | boolean | N | |

**flash_deals** — std+actor: id uuid PK; title varchar(120) N; starts_at, ends_at timestamptz N (CHECK ends_at > starts_at) — "Ends in" countdown [C]; is_active boolean N.

**flash_deal_items**
| Column | Type | Null | Description |
|---|---|---|---|
| flash_deal_id | uuid PK FK→flash_deals CASCADE | N | |
| product_id | uuid PK FK→products CASCADE | N | |
| deal_price | numeric(12,2) | N | |
| qty_allocated | integer | N | |
| qty_claimed | integer | N | "x% claimed" bar (ProductCard) [C] |

### 8.7 Customer account

**addresses** — std+soft
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | uuid | PK | N | | | |
| user_id | uuid | FK→users CASCADE | N | | | |
| label | varchar(40) | | N | | | "Home", "Office" [C] |
| address_type | text | | N | 'home' | IN (home, office, other) | Checkout "Address type" [C] |
| contact_name | varchar(120) | | N | | | [C] |
| phone_country_code | varchar(5) | | N | | | [C] |
| phone | varchar(20) | | N | | | [C] |
| line1 | varchar(160) | | N | | | Street [C] |
| line2 | varchar(80) | | Y | | | Apt/suite [C] |
| city | varchar(80) | | N | | | [C] |
| region | varchar(80) | | N | | | State [C] |
| postal_code | varchar(20) | | N | | | [C] |
| country_iso2 | char(2) | FK→countries | N | | | [C] |
| delivery_instructions | varchar(300) | | Y | | | [C] |
| is_default | boolean | | N | false | partial UQ(user_id) WHERE is_default AND deleted_at IS NULL | [C] |

**wishlist_items**
| Column | Type | Key | Null | Description |
|---|---|---|---|---|
| user_id | uuid | PK, FK→users CASCADE | N | |
| product_id | uuid | PK, FK→products CASCADE | N | |
| variant_id | uuid | FK→product_variants SET NULL | Y | |
| price_at_add | numeric(12,2) | | N | Drives price-drop alerts [C] |
| notify_back_in_stock | boolean | | N | Restock alerts [C] |
| created_at | timestamptz | | N | Sort "recently added" |

### 8.8 Cart

**carts** — std
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | uuid | PK | N | | | |
| user_id | uuid | FK→users CASCADE | Y | | partial UQ(user_id) WHERE status='active' | |
| guest_token | char(43) | UQ | Y | | user_id OR guest_token required | Guest checkout [C] |
| status | text | | N | 'active' | IN (active, converted, abandoned, merged) | |
| currency | char(3) | | N | 'USD' | | |
| expires_at | timestamptz | | Y | | | |

**cart_items** — std
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | uuid | PK | N | | | |
| cart_id | uuid | FK→carts CASCADE | N | | | |
| product_id | uuid | FK→products CASCADE | N | | | |
| variant_id | uuid | FK→product_variants CASCADE | Y | | UQ(cart_id, product_id, variant_id) NULLS NOT DISTINCT | |
| quantity | integer | | N | 1 | ≥ product.min_order_qty | [C] |
| is_selected | boolean | | N | true | | "Select item" → only selected items checked out [C] |
| added_at | timestamptz | | N | now() | | |

**cart_store_options** — std
| Column | Type | Null | Description |
|---|---|---|---|
| cart_id | uuid PK FK→carts CASCADE | N | |
| store_id | uuid PK FK→stores CASCADE | N | |
| shipping_method_id | uuid FK→shipping_methods | N | Per-seller "Delivery" choice [C] |
| note | varchar(500) | Y | "Order note (optional)" [A: per seller] |

### 8.9 Orders & fulfilment

**orders** — std
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | uuid | PK | N | | | |
| order_number | bigint | UQ | N | seq start 100000 | | "#100196" [C] |
| customer_id | uuid | FK→users SET NULL | Y | | | Null for guest [C] |
| customer_email | citext | | N | | | Confirmation email [C] |
| customer_phone | varchar(24) | | N | | | Admin list shows phone [C] |
| is_multi_seller | boolean | | N | | | "Multi-seller · Single seller" [C] |
| currency | char(3) | | N | 'USD' | | |
| subtotal | numeric(12,2) | | N | | ≥0 | [C] |
| product_discount_total | numeric(12,2) | | N | 0 | | [C] |
| coupon_discount_total | numeric(12,2) | | N | 0 | | [C] |
| shipping_total | numeric(12,2) | | N | 0 | | [C] |
| tax_total | numeric(12,2) | | N | 0 | | [C] |
| grand_total | numeric(12,2) | | N | | = subtotal − discounts + shipping + tax | [C] |
| payment_method | text | | N | | IN (card, wallet, stripe_link, cod) | [C] |
| payment_status | text | | N | 'pending' | IN (pending, authorized, paid, partially_refunded, refunded, failed, cod_pending) | [C] |
| cod_change_for | numeric(12,2) | | Y | | method=cod | "Bring change" [C] |
| delivery_code | varchar(8) | | N | | | Delivery verification code [C] |
| billing_same_as_shipping | boolean | | N | true | | [C] |
| terms_accepted_at | timestamptz | | N | | | [C] |
| placed_at | timestamptz | | N | now() | | [C] |
| ip_address | inet | | Y | | | Fraud |

**order_addresses** (snapshot; immutable)
| Column | Type | Null | Description |
|---|---|---|---|
| order_id | uuid PK FK→orders CASCADE | N | |
| kind | text PK | N | IN (shipping, billing) |
| source_address_id | uuid FK→addresses SET NULL | Y | |
| contact_name, phone_country_code, phone, email, address_type, line1, line2, city, region, postal_code, country_iso2 | as addresses | mixed | Snapshot of checkout form [C] |

**sub_orders** — std
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | uuid | PK | N | | | |
| order_id | uuid | FK→orders RESTRICT | N | | | |
| store_id | uuid | FK→stores RESTRICT | N | | UQ(order_id, store_id) | |
| part_no | smallint | | N | | UQ(order_id, part_no) | "#100196-2" [C] |
| status | text | | N | 'pending' | IN (pending, confirmed, processing, shipped, out_for_delivery, delivered, delivery_failed, cancelled, returned) | [C] |
| shipping_method_id | uuid | FK→shipping_methods | N | | | [C] |
| subtotal | numeric(12,2) | | N | | | |
| product_discount | numeric(12,2) | | N | 0 | | |
| coupon_discount | numeric(12,2) | | N | 0 | | |
| shipping_fee | numeric(12,2) | | N | 0 | | |
| tax_amount | numeric(12,2) | | N | 0 | | |
| total | numeric(12,2) | | N | | | "Seller total" [C] |
| commission_rate | numeric(5,2) | | N | | | Snapshot (10 %) [C] |
| commission_amount | numeric(12,2) | | N | | | [C] |
| seller_net_amount | numeric(12,2) | | N | | | "Your payout" [C] |
| settlement_status | text | | N | 'due' | IN (due, in_progress, settled, on_hold) | [C] |
| customer_note | varchar(500) | | Y | | | |
| estimated_delivery_on | date | | Y | | | "arrives …" [C] |
| delivered_at | timestamptz | | Y | | | Starts payout clock & return window |
| cancelled_at | timestamptz | | Y | | | |
| cancel_reason | text | | Y | | | "Cancel package" [C] |
| cancelled_by | uuid | FK→users SET NULL | Y | | | |

**order_items** — std
| Column | Type | Key | Null | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | PK | N | | |
| sub_order_id | uuid | FK→sub_orders CASCADE | N | | |
| product_id | uuid | FK→products SET NULL | Y | | Product may be deleted later [C] |
| variant_id | uuid | FK→product_variants SET NULL | Y | | |
| product_name | varchar(200) | | N | | Snapshot |
| variant_label | varchar(120) | | Y | | |
| sku | varchar(64) | | N | | |
| thumbnail_file_id | uuid | FK→files SET NULL | Y | | |
| quantity | integer | | N | >0 | [C] |
| unit_price | numeric(12,2) | | N | | [C] |
| discount_amount | numeric(12,2) | | N | ≥0 | [C] |
| line_total | numeric(12,2) | | N | | [C] |
| status | text | | N | IN (active, cancelled, returned) | Vendor "Edit items" [C] |
| is_digital | boolean | | N | | Grants download access |

**sub_order_status_history**
| Column | Type | Null | Description |
|---|---|---|---|
| id | bigint PK identity | N | |
| sub_order_id | uuid FK→sub_orders CASCADE | N | |
| from_status / to_status | text | Y/N | |
| note | text | Y | |
| changed_by | uuid FK→users SET NULL | Y | Null = system |
| customer_notified_at | timestamptz | Y | "The customer is emailed whenever the status changes" [C] |
| created_at | timestamptz | N | |

**shipments** — std
| Column | Type | Key | Null | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | PK | N | | |
| sub_order_id | uuid | FK→sub_orders CASCADE | N | | 1:N (split shipments possible) |
| carrier_id | uuid | FK→carriers | Y | | [C] |
| tracking_number | varchar(64) | | Y | UQ(carrier_id, tracking_number) | [C] |
| delivery_partner_id | uuid | FK→delivery_partners SET NULL | Y | | "Courier" [C] |
| ships_from_city | varchar(80) | | Y | | [C] |
| status | text | | N | IN (label_created, in_transit, out_for_delivery, delivered, exception, returned) | |
| shipped_at / delivered_at | timestamptz | | Y | | |
| eta_at | timestamptz | | Y | | [C] |
| label_file_id | uuid | FK→files | Y | | "Print labels" [C] |

**shipment_events**
| Column | Type | Null | Description |
|---|---|---|---|
| id | bigint PK identity | N | |
| shipment_id | uuid FK→shipments CASCADE | N | |
| event_code | text | N | order_placed, packed, picked_up, arrived_at_hub, out_for_delivery, delivered, delay_reported [C] |
| description | text | N | "Weather hold at Columbus hub" [C] |
| location | varchar(120) | Y | "Newark, NJ" [C] |
| occurred_at | timestamptz | N | |
| source | text | N | IN (carrier_webhook, seller, system) |

**delivery_partners** — std+soft
| Column | Type | Null | Description |
|---|---|---|---|
| id | uuid PK | N | |
| user_id | uuid FK→users SET NULL | Y | When partners get logins (future) |
| name | varchar(120) | N | [C] |
| company | varchar(120) | Y | [C] |
| phone | varchar(24) | Y | |
| rating_avg | numeric(3,2) | N | [C] |
| delivered_count | integer | N | [C] |
| status | text | N | IN (active, inactive) |

**invoices**
| Column | Type | Key | Null | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | PK | N | | |
| invoice_number | varchar(32) | UQ | N | | "INV-100193" [C] |
| order_id | uuid | FK→orders RESTRICT | N | | |
| sub_order_id | uuid | FK→sub_orders RESTRICT | Y | | Null = customer invoice for whole order |
| file_id | uuid | FK→files | Y | | Generated PDF |
| issued_at | timestamptz | | N | | |

**return_requests** — std
| Column | Type | Null | Description |
|---|---|---|---|
| id | uuid PK | N | |
| sub_order_id | uuid FK→sub_orders RESTRICT | N | |
| customer_id | uuid FK→users SET NULL | Y | |
| reason | text | N | |
| status | text | N | IN (requested, approved, rejected, received, refunded) |
| requested_at | timestamptz | N | ≤ delivered_at + return_window_days |
| received_at | timestamptz | Y | "Return received" [C Waypoint] |

**return_request_items** — return_request_id PK FK CASCADE; order_item_id PK FK→order_items RESTRICT; quantity integer N > 0; restock boolean N.

### 8.10 Payments & finance

**payments** — std
| Column | Type | Key | Null | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | PK | N | | |
| order_id | uuid | FK→orders RESTRICT | N | | |
| sub_order_id | uuid | FK→sub_orders RESTRICT | Y | | COD: each courier collects separately [C] |
| provider | text | | N | IN (stripe, cod) | |
| method | text | | N | IN (card, apple_pay, google_pay, stripe_link, cod) | [C] |
| stripe_payment_intent_id | varchar(64) | UQ | Y | | "pi_3QvM…" [C] |
| card_brand | varchar(20) | | Y | | Visa [C] |
| card_last4 | char(4) | | Y | | "•••• 4242" [C] |
| amount | numeric(12,2) | | N | >0 | |
| currency | char(3) | | N | | |
| status | text | | N | IN (requires_action, processing, authorized, succeeded, failed, canceled) | |
| failure_code | varchar(60) | | Y | | `card_declined` [C] |
| captured_at | timestamptz | | Y | | |

**saved_payment_methods** — std+soft
| Column | Type | Null | Description |
|---|---|---|---|
| id | uuid PK | N | |
| user_id | uuid FK→users CASCADE | N | |
| stripe_payment_method_id | varchar(64) UQ | N | Never store PAN [C "Stoa never sees…"] |
| brand / last4 / exp_month / exp_year | | N | |
| is_default | boolean | N | partial UQ(user_id) |

**refunds** — std
| Column | Type | Null | Description |
|---|---|---|---|
| id | uuid PK | N | |
| sub_order_id | uuid FK→sub_orders RESTRICT | N | |
| payment_id | uuid FK→payments RESTRICT | N | |
| return_request_id | uuid FK→return_requests SET NULL | Y | |
| amount | numeric(12,2) | N | > 0, ≤ captured |
| reason | text | N | |
| status | text | N | IN (pending, succeeded, failed) |
| stripe_refund_id | varchar(64) UQ | Y | |
| borne_by | text | N | IN (seller, platform) [C "Borne by"] |
| processed_at | timestamptz | Y | |

**ledger_entries** (append-only; never updated except `status`/`payout_id`)
| Column | Type | Key | Null | Constraints | Description |
|---|---|---|---|---|---|
| id | bigint | PK identity | N | | |
| account | text | | N | IN (store, platform) | Whose balance |
| store_id | uuid | FK→stores RESTRICT | Y | required when account=store | |
| order_id | uuid | FK→orders RESTRICT | Y | | |
| sub_order_id | uuid | FK→sub_orders RESTRICT | Y | | |
| entry_type | text | | N | IN (sale, shipping_income, tax_collected, commission, product_discount, coupon_expense, refund, delivery_incentive, payout, adjustment) | Every report line in pages 23, 31, 36, 38, 39 [C] |
| amount | numeric(12,2) | | N | signed: + credit, − debit | |
| status | text | | N | IN (pending, on_hold, available, paid_out, reversed) | "On hold until delivery", "Paid out" [C] |
| available_at | timestamptz | | Y | | delivered_at + 7 days [C] |
| payout_id | uuid | FK→payouts SET NULL | Y | | |
| coupon_id | uuid | FK→coupons SET NULL | Y | | Expense row "FREESHIP75" [C] |
| description | text | | Y | | |
| created_at | timestamptz | | N | | |

**payouts** — std
| Column | Type | Null | Description |
|---|---|---|---|
| id | uuid PK | N | |
| store_id | uuid FK→stores RESTRICT | N | |
| amount | numeric(12,2) | N | > 0 |
| trigger | text | N | IN (automatic, manual_withdraw) — "Withdraw" [C] |
| status | text | N | IN (pending, in_transit, paid, failed, canceled) |
| stripe_payout_id / stripe_transfer_id | varchar(64) UQ | Y | |
| requested_by | uuid FK→users SET NULL | Y | |
| arrival_on | date | Y | |
| failure_reason | text | Y | |

### 8.11 Promotions

**coupons** — std+soft+actor
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | uuid | PK | N | | | |
| store_id | uuid | FK→stores CASCADE | Y | | | Null = platform-wide coupon [A] |
| coupon_type | text | | N | | IN (discount_on_purchase, free_delivery, first_order) | [C] |
| title | varchar(120) | | N | | | [C] |
| code | citext | | N | | `^[A-Z0-9]{4,20}$`; partial UQ(code) WHERE deleted_at IS NULL | [C] |
| customer_id | uuid | FK→users CASCADE | Y | | | Null = All customers [C] |
| limit_per_user | integer | | N | 1 | ≥1 | [C] |
| discount_type | text | | Y | | IN (amount, percentage); null for free_delivery | [C] |
| discount_value | numeric(12,2) | | Y | | >0; ≤100 if % | [C] |
| max_discount | numeric(12,2) | | Y | | | [C] |
| min_purchase | numeric(12,2) | | N | 0 | | Store items only [C] |
| starts_on | date | | N | | | [C] |
| expires_on | date | | N | | > starts_on | [C] |
| is_active | boolean | | N | true | | Pause/resume [C] |
| discount_bearer | text | | N | 'seller' | IN (seller, platform) | [C] |
| usage_count | integer | | N | 0 | | "Used N times" [C] |

**coupon_redemptions**
| Column | Type | Null | Description |
|---|---|---|---|
| id | uuid PK | N | |
| coupon_id | uuid FK→coupons RESTRICT | N | |
| user_id | uuid FK→users SET NULL | Y | |
| order_id / sub_order_id | uuid FK | N | |
| discount_amount | numeric(12,2) | N | |
| created_at | timestamptz | N | UQ(coupon_id, sub_order_id) |

### 8.12 Reviews

**product_reviews** — std+soft
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | uuid | PK | N | | | |
| review_number | bigint | UQ | N | identity | | "#ID" [C] |
| product_id | uuid | FK→products SET NULL | Y | | | "Listing deleted" still shown [C] |
| store_id | uuid | FK→stores CASCADE | N | | | |
| order_item_id | uuid | FK→order_items RESTRICT | N | | UQ | Verified buyer, after delivery [C] |
| customer_id | uuid | FK→users SET NULL | Y | | | |
| rating | smallint | | N | | 1–5 | [C] |
| comment | text | | Y | | | "No written comment" allowed [C] |
| is_visible | boolean | | N | true | | Visible toggle (seller & admin) [C] |
| hidden_by | uuid | FK→users | Y | | | |

**review_replies** — std+soft
| Column | Type | Null | Description |
|---|---|---|---|
| id | uuid PK | N | |
| review_id | uuid FK→product_reviews CASCADE | N | |
| author_user_id | uuid FK→users SET NULL | Y | |
| author_type | text | N | IN (seller, admin) — "Response from Marlow & Finch", "Stoa team replied" [C] |
| body | text | N | |
| is_ai_drafted | boolean | N | "Draft with AI" [C] |

**review_attachments** — review_id PK FK CASCADE; file_id PK FK→files RESTRICT; sort_order smallint. ("Photo", "Receipt.pdf" [C])

### 8.13 Messaging & support

**conversations** — std
| Column | Type | Key | Null | Constraints | Description |
|---|---|---|---|---|---|
| id | uuid | PK | N | | |
| customer_id | uuid | FK→users CASCADE | N | | |
| channel | text | | N | IN (assist, seller, order_updates) | [C] Inbox types |
| store_id | uuid | FK→stores SET NULL | Y | required when channel=seller | |
| order_id | uuid | FK→orders SET NULL | Y | | Search by order [C] |
| sub_order_id | uuid | FK→sub_orders SET NULL | Y | | |
| subject | varchar(160) | | Y | | |
| status | text | | N | IN (open, handed_off, closed) | Assist → seller/specialist hand-off [C] |
| is_read_only | boolean | | N | | Order updates read-only [C] |
| last_message_at | timestamptz | | Y | | Inbox sort |
| customer_unread_count | integer | | N | | |

**messages**
| Column | Type | Null | Description |
|---|---|---|---|
| id | uuid PK | N | |
| conversation_id | uuid FK→conversations CASCADE | N | |
| sender_type | text | N | IN (customer, assistant_ai, seller, staff, system) [C] |
| sender_user_id | uuid FK→users SET NULL | Y | |
| body | text | Y | Null when attachment-only |
| metadata | jsonb | Y | AI tool calls / order cards |
| created_at | timestamptz | N | |
| read_at | timestamptz | Y | |

**message_attachments** — message_id PK FK CASCADE; file_id PK FK→files RESTRICT.

**support_tickets** — std
| Column | Type | Key | Null | Default | Constraints | Description |
|---|---|---|---|---|---|---|
| id | uuid | PK | N | | | |
| ticket_number | varchar(16) | UQ | N | 'TK-' ‖ seq | | "TK-20418" [C] |
| user_id | uuid | FK→users CASCADE | N | | | |
| subject | varchar(160) | | N | | ≥4 chars [C] | |
| type | text | | N | | IN (website, order_delivery, refund_return, payment_checkout, seller_complaint, account_security) | [C] |
| priority | text | | N | | IN (low, medium, high, urgent) | [C] |
| status | text | | N | 'open' | IN (open, in_progress, awaiting_customer, resolved, closed) | Tabs [C] |
| order_id | uuid | FK→orders SET NULL | Y | | | Related order [C] |
| store_id | uuid | FK→stores SET NULL | Y | | | Related seller [C] |
| description | text | | N | | ≥20 chars [C] | |
| assigned_to | uuid | FK→users SET NULL | Y | | | [A] |
| first_response_due_at | timestamptz | | N | | | 24 h SLA [C] |
| resolved_at / reopened_at | timestamptz | | Y | | | Mark resolved / Reopen [C] |

**ticket_messages** — id uuid PK; ticket_id FK CASCADE N; author_user_id FK SET NULL; author_type IN (customer, staff, system) N; body text N; is_internal boolean N default false; created_at.

**ticket_attachments** — ticket_id PK FK CASCADE; file_id PK FK→files; ticket_message_id FK NULL. Trigger enforces ≤ 4 per ticket [C].

### 8.14 Notifications, newsletter

**notifications**
| Column | Type | Null | Description |
|---|---|---|---|
| id | uuid PK | N | |
| user_id | uuid FK→users CASCADE | N | |
| store_id | uuid FK→stores CASCADE | Y | Seller-scoped |
| type | varchar(60) | N | `order.new`, `ticket.reply`, `product.approved`, `product.denied`, `payout.paid`, `price_drop`, `back_in_stock` |
| title | varchar(160) | N | |
| body | text | Y | |
| data | jsonb | Y | `{order_id:…}` |
| link_url | text | Y | |
| read_at | timestamptz | Y | Bell badges "New orders", "Support tickets" [C] |
| created_at | timestamptz | N | |

**newsletter_subscribers** — id uuid PK; email citext UQ N; user_id FK SET NULL; source varchar(40); subscribed_at N; unsubscribed_at Y. [C footer]

### 8.15 Audit & system

**audit_logs** (partitioned monthly by `created_at`)
| Column | Type | Null | Description |
|---|---|---|---|
| id | bigint identity | N | PK (id, created_at) |
| actor_user_id | uuid | Y | No FK (logs outlive users) |
| actor_role | varchar(40) | Y | |
| store_id | uuid | Y | |
| action | varchar(80) | N | `product.approve`, `customer.block`, `order.status_change`, `coupon.delete` |
| entity_type | varchar(60) | N | |
| entity_id | uuid | N | |
| before / after | jsonb | Y | Diff (secrets redacted) |
| ip_address | inet | Y | |
| user_agent | text | Y | |
| created_at | timestamptz | N | |

**ai_generation_usage** — id bigint PK; store_id FK→stores CASCADE N; user_id FK SET NULL; feature IN (product_listing, review_reply, support_assist) N; period_month date N; tokens_used integer; created_at. Remaining = setting − count in month ("AI generations left") [C].

## 9. Primary Key and Foreign Key Architecture

- **PK strategy:** `uuid` v7 (time-ordered → index-friendly, safe to expose, merge-safe across services). High-volume append-only tables (`ledger_entries`, `stock_movements`, `shipment_events`, `sub_order_status_history`, `audit_logs`) use `bigint` keys from a sequence (Prisma `autoincrement()` → `bigserial`; `smallint` ids of `roles`/`permissions` → `smallserial`).
- **Human-facing numbers** are separate `UNIQUE` columns fed by sequences: `order_number` (100000+), `product_number`, `request_number`, `review_number`, `ticket_number`, `invoice_number`. Sub-order display = `order_number || '-' || part_no`.
- **Junction tables** use composite PKs.
- **FK rules:** every FK is indexed. Delete actions chosen per business rule:
  - `RESTRICT` for anything financial (orders, sub_orders, payments, refunds, ledger, payouts, invoices) — money records are never cascaded away.
  - `CASCADE` for pure children (variants, images, cart items, messages, attachments junctions).
  - `SET NULL` for actor/reference links where the parent may be soft-deleted or anonymised (customer on orders, product on order_items/reviews).
- Users and stores are **soft-deleted**; hard deletion only via the account-deletion job, which anonymises PII and relies on the `SET NULL` rules ("Past orders stay on record" [C]).

## 10. Database Relationships

| Parent | Child | FK | Type | On delete |
|---|---|---|---|---|
| users | user_roles | user_id | 1:N (M:N with roles) | CASCADE |
| roles | user_roles | role_id | 1:N | RESTRICT |
| roles ↔ permissions | role_permissions | role_id, permission_id | M:N | CASCADE |
| users | oauth_accounts, sessions, auth_tokens | user_id | 1:N | CASCADE |
| users | notification_preferences | user_id | 1:N | CASCADE |
| users | stores | owner_user_id | 1:N (normally 1) | RESTRICT |
| stores | store_tax_profiles | store_id | 1:1 | CASCADE |
| stores | store_payout_accounts | store_id | 1:1 | CASCADE |
| users ↔ stores | store_followers | user_id, store_id | M:N | CASCADE |
| categories | categories | parent_id | 1:N self | RESTRICT |
| categories | products | category_id | 1:N | RESTRICT |
| brands | products | brand_id | 1:N | SET NULL |
| stores | products | store_id | 1:N | RESTRICT |
| products | product_translations, product_images, product_variants, product_specifications, product_files | product_id | 1:N | CASCADE |
| products | product_seo | product_id | 1:1 | CASCADE |
| products ↔ tags | product_tags | | M:N | CASCADE |
| products | product_approval_requests | product_id | 1:N | CASCADE |
| products / product_variants | stock_movements | product_id / variant_id | 1:N | CASCADE |
| flash_deals ↔ products | flash_deal_items | | M:N | CASCADE |
| users | addresses | user_id | 1:N | CASCADE |
| users ↔ products | wishlist_items | | M:N | CASCADE |
| users | carts | user_id | 1:N (1 active) | CASCADE |
| carts | cart_items | cart_id | 1:N | CASCADE |
| carts ↔ stores | cart_store_options | | M:N | CASCADE |
| users | orders | customer_id | 1:N | SET NULL |
| orders | order_addresses | order_id | 1:2 | CASCADE |
| orders | sub_orders | order_id | 1:N | RESTRICT |
| stores | sub_orders | store_id | 1:N | RESTRICT |
| sub_orders | order_items | sub_order_id | 1:N | CASCADE |
| sub_orders | sub_order_status_history | sub_order_id | 1:N | CASCADE |
| sub_orders | shipments | sub_order_id | 1:N | CASCADE |
| shipments | shipment_events | shipment_id | 1:N | CASCADE |
| carriers / delivery_partners | shipments | carrier_id / delivery_partner_id | 1:N | SET NULL |
| orders / sub_orders | invoices | | 1:N | RESTRICT |
| sub_orders | return_requests | sub_order_id | 1:N | RESTRICT |
| return_requests ↔ order_items | return_request_items | | M:N | CASCADE/RESTRICT |
| orders / sub_orders | payments | | 1:N | RESTRICT |
| payments / sub_orders | refunds | | 1:N | RESTRICT |
| stores / orders / sub_orders | ledger_entries | | 1:N | RESTRICT |
| payouts | ledger_entries | payout_id | 1:N | SET NULL |
| stores | payouts | store_id | 1:N | RESTRICT |
| stores | coupons | store_id | 1:N | CASCADE |
| coupons | coupon_redemptions | coupon_id | 1:N | RESTRICT |
| order_items | product_reviews | order_item_id | 1:1 | RESTRICT |
| product_reviews | review_replies, review_attachments | review_id | 1:N | CASCADE |
| users | conversations | customer_id | 1:N | CASCADE |
| conversations | messages | conversation_id | 1:N | CASCADE |
| users | support_tickets | user_id | 1:N | CASCADE |
| support_tickets | ticket_messages, ticket_attachments | ticket_id | 1:N | CASCADE |
| users | notifications | user_id | 1:N | CASCADE |
| files | (all `*_file_id`, attachment junctions) | | 1:N | SET NULL / RESTRICT |

## 11. Overall ER Diagram

```mermaid
erDiagram
  users ||--o{ user_roles : has
  roles ||--o{ user_roles : grants
  roles ||--o{ role_permissions : includes
  permissions ||--o{ role_permissions : in
  users ||--o{ oauth_accounts : links
  users ||--o{ sessions : opens
  users ||--o{ auth_tokens : receives
  users ||--o{ stores : owns
  stores ||--|| store_tax_profiles : has
  stores ||--|| store_payout_accounts : has
  users ||--o{ store_followers : follows
  stores ||--o{ store_followers : followed_by
  categories ||--o{ categories : parent_of
  categories ||--o{ products : classifies
  brands ||--o{ products : brands
  stores ||--o{ products : lists
  products ||--o{ product_variants : has
  products ||--o{ product_images : has
  products ||--o{ product_translations : has
  products ||--o{ product_specifications : has
  products ||--|| product_seo : has
  products ||--o{ product_files : has
  products ||--o{ product_tags : tagged
  tags ||--o{ product_tags : tags
  products ||--o{ product_approval_requests : reviewed_in
  products ||--o{ stock_movements : moves
  flash_deals ||--o{ flash_deal_items : contains
  products ||--o{ flash_deal_items : featured_in
  users ||--o{ addresses : saves
  users ||--o{ wishlist_items : saves
  products ||--o{ wishlist_items : wished
  users ||--o{ carts : owns
  carts ||--o{ cart_items : contains
  carts ||--o{ cart_store_options : configures
  products ||--o{ cart_items : added
  users ||--o{ orders : places
  orders ||--|{ order_addresses : snapshots
  orders ||--|{ sub_orders : splits_into
  stores ||--o{ sub_orders : fulfils
  sub_orders ||--|{ order_items : contains
  sub_orders ||--o{ sub_order_status_history : logs
  sub_orders ||--o{ shipments : ships
  shipments ||--o{ shipment_events : tracks
  carriers ||--o{ shipments : carries
  delivery_partners ||--o{ shipments : delivers
  orders ||--o{ invoices : billed
  sub_orders ||--o{ return_requests : returned
  return_requests ||--|{ return_request_items : includes
  orders ||--o{ payments : paid_by
  payments ||--o{ refunds : refunded
  sub_orders ||--o{ refunds : refunded
  sub_orders ||--o{ ledger_entries : books
  stores ||--o{ ledger_entries : balances
  stores ||--o{ payouts : receives
  payouts ||--o{ ledger_entries : settles
  stores ||--o{ coupons : issues
  coupons ||--o{ coupon_redemptions : used
  orders ||--o{ coupon_redemptions : applies
  order_items ||--o| product_reviews : reviewed
  products ||--o{ product_reviews : rated
  product_reviews ||--o{ review_replies : answered
  users ||--o{ conversations : chats
  conversations ||--o{ messages : contains
  users ||--o{ support_tickets : opens
  support_tickets ||--o{ ticket_messages : contains
  users ||--o{ notifications : receives
```

## 12. Module-Wise ER Diagrams

### 12.1 Authentication & user management

```mermaid
erDiagram
  users {
    uuid id PK
    citext email UK
    text password_hash
    text status
    uuid avatar_file_id FK
    timestamptz email_verified_at
  }
  roles { smallint id PK
    varchar key UK
    text scope }
  permissions { smallint id PK
    varchar key UK }
  user_roles { uuid id PK
    uuid user_id FK
    smallint role_id FK
    uuid store_id FK }
  role_permissions { smallint role_id PK
    smallint permission_id PK }
  oauth_accounts { uuid id PK
    uuid user_id FK
    text provider }
  sessions { uuid id PK
    uuid user_id FK
    text surface
    boolean remember_me }
  auth_tokens { uuid id PK
    uuid user_id FK
    text purpose }
  stores { uuid id PK
    uuid owner_user_id FK }
  users ||--o{ user_roles : ""
  roles ||--o{ user_roles : ""
  stores ||--o{ user_roles : scopes
  roles ||--o{ role_permissions : ""
  permissions ||--o{ role_permissions : ""
  users ||--o{ oauth_accounts : ""
  users ||--o{ sessions : ""
  users ||--o{ auth_tokens : ""
  users ||--o{ stores : owns
```

### 12.2 Catalog & approvals

```mermaid
erDiagram
  stores ||--o{ products : lists
  categories ||--o{ categories : parent
  categories ||--o{ products : ""
  brands ||--o{ products : ""
  products ||--o{ product_variants : ""
  products ||--o{ product_images : ""
  products ||--o{ product_translations : ""
  products ||--o{ product_specifications : ""
  products ||--|| product_seo : ""
  products ||--o{ product_files : ""
  products ||--o{ product_tags : ""
  tags ||--o{ product_tags : ""
  products ||--o{ product_approval_requests : ""
  products ||--o{ stock_movements : ""
  product_variants ||--o{ stock_movements : ""
  files ||--o{ product_images : ""
  products {
    uuid id PK
    bigint product_number UK
    uuid store_id FK
    uuid category_id FK
    uuid brand_id FK
    text product_type
    numeric unit_price
    numeric final_price
    integer stock_qty
    text approval_status
    boolean is_active
  }
  product_approval_requests {
    uuid id PK
    bigint request_number UK
    uuid product_id FK
    text request_type
    text status
    text deny_reason
  }
```

### 12.3 Cart → order → fulfilment workflow

```mermaid
erDiagram
  carts ||--o{ cart_items : ""
  carts ||--o{ cart_store_options : ""
  shipping_methods ||--o{ cart_store_options : ""
  orders ||--|{ order_addresses : ""
  orders ||--|{ sub_orders : ""
  stores ||--o{ sub_orders : ""
  shipping_methods ||--o{ sub_orders : ""
  sub_orders ||--|{ order_items : ""
  sub_orders ||--o{ sub_order_status_history : ""
  sub_orders ||--o{ shipments : ""
  carriers ||--o{ shipments : ""
  delivery_partners ||--o{ shipments : ""
  shipments ||--o{ shipment_events : ""
  orders ||--o{ invoices : ""
  sub_orders ||--o{ invoices : ""
  sub_orders ||--o{ return_requests : ""
  return_requests ||--|{ return_request_items : ""
  order_items ||--o{ return_request_items : ""
  orders {
    uuid id PK
    bigint order_number UK
    uuid customer_id FK
    numeric grand_total
    text payment_status
    varchar delivery_code
  }
  sub_orders {
    uuid id PK
    uuid order_id FK
    uuid store_id FK
    smallint part_no
    text status
    numeric commission_amount
    numeric seller_net_amount
    text settlement_status
  }
```

### 12.4 Payments, ledger, payouts, coupons

```mermaid
erDiagram
  orders ||--o{ payments : ""
  sub_orders ||--o{ payments : cod
  payments ||--o{ refunds : ""
  sub_orders ||--o{ refunds : ""
  return_requests ||--o{ refunds : ""
  stores ||--o{ ledger_entries : ""
  sub_orders ||--o{ ledger_entries : ""
  payouts ||--o{ ledger_entries : ""
  coupons ||--o{ ledger_entries : expense
  stores ||--o{ payouts : ""
  stores ||--|| store_payout_accounts : ""
  stores ||--o{ coupons : ""
  coupons ||--o{ coupon_redemptions : ""
  sub_orders ||--o{ coupon_redemptions : ""
  users ||--o{ saved_payment_methods : ""
  ledger_entries {
    bigint id PK
    text account
    uuid store_id FK
    uuid sub_order_id FK
    text entry_type
    numeric amount
    text status
    uuid payout_id FK
  }
```

### 12.5 Reviews, messaging, support, notifications

```mermaid
erDiagram
  order_items ||--o| product_reviews : ""
  products ||--o{ product_reviews : ""
  stores ||--o{ product_reviews : ""
  product_reviews ||--o{ review_replies : ""
  product_reviews ||--o{ review_attachments : ""
  users ||--o{ conversations : ""
  stores ||--o{ conversations : ""
  orders ||--o{ conversations : ""
  conversations ||--o{ messages : ""
  messages ||--o{ message_attachments : ""
  users ||--o{ support_tickets : ""
  orders ||--o{ support_tickets : ""
  stores ||--o{ support_tickets : ""
  support_tickets ||--o{ ticket_messages : ""
  support_tickets ||--o{ ticket_attachments : ""
  users ||--o{ notifications : ""
  files ||--o{ review_attachments : ""
  files ||--o{ message_attachments : ""
  files ||--o{ ticket_attachments : ""
```

## 13. Page-to-Database Table Mapping (All 52 Pages)

Shared on every storefront page (header/footer/mini-cart/quick-view): `categories`, `products`, `stores`, `carts`, `cart_items`, `wishlist_items`, `newsletter_subscribers`. Shared on every Seller Hub/Admin page (shell): `users`, `notifications`, `stores`. These are not repeated below.

| # | Page | Functionality | Related tables | Main operations |
|---|---|---|---|---|
| 1 | Home | Landing merchandising | banners, flash_deals, flash_deal_items, products, categories, brands, stores | Read (cached), aggregate counts |
| 2 | Covet Home (bundle) | Offline Home copy | same as 1 | Read |
| 3 | Category Page | Browse + filter | products, categories, brands, stores, product_variants | Search, filter, sort, paginate, facet counts |
| 4 | Product Detail | PDP | products, product_variants, product_images, product_specifications, product_translations, product_seo, stores, product_reviews, wishlist_items, cart_items | Read, create cart item / wishlist |
| 5 | All Stores | Store directory | stores, categories, brands, store_followers | Search, filter, sort, paginate |
| 6 | Vendor Store | Storefront | stores, products, store_followers, categories, brands | Read, follow/unfollow, filter products |
| 7 | Cart | Edit cart | carts, cart_items, cart_store_options, shipping_methods, products, product_variants | CRUD items, select, update qty |
| 8 | Checkout | Addresses | addresses, countries, users (create account), carts, tax_rates, shipping_methods, coupons | Read, create address/user, compute totals |
| 9 | Payment | Pay & place order | orders, order_addresses, sub_orders, order_items, payments, saved_payment_methods, coupon_redemptions, stock_movements, ledger_entries | Transactional create |
| 10 | Order Success | Confirmation | orders, sub_orders, order_items, payments, order_addresses, invoices | Read, poll payment status |
| 11 | Login | Customer sign-in | users, oauth_accounts, sessions, auth_tokens | Read, create session, reset |
| 12 | Register | Sign-up | users, user_roles, oauth_accounts, sessions | Create |
| 13 | User Dashboard | Profile & overview | users, files, addresses, orders, notification_preferences, account_requests | Read, update profile/password, create requests |
| 14 | UserOrder | Order history | orders, sub_orders, order_items, stores, invoices | Read, filter by tab, sort, paginate |
| 15 | UserOrderDetails | Order detail | orders, order_addresses, sub_orders, order_items, shipments, payments, stores, product_reviews, sub_order_status_history | Read, cancel sub-order, create review |
| 16 | UserTrackOrder | Tracking | orders, sub_orders, shipments, shipment_events, carriers, delivery_partners, addresses | Lookup by number, read timeline |
| 17 | UserWishlist | Wishlist | wishlist_items, products, product_variants, stores, brands, cart_items | Read, delete, bulk add to cart, sort |
| 18 | UserAddress | Address book | addresses, countries | CRUD, set default |
| 19 | UserChat | Inbox | conversations, messages, message_attachments, files, stores, orders | Read, create message, search |
| 20 | SupportTickit | Tickets | support_tickets, ticket_messages, ticket_attachments, files, orders, sub_orders, stores | Create, read, filter, update status |
| 21 | Vendor Register | Seller application | users, stores, user_roles, files, countries, store_payout_accounts | Create (pending), slug check |
| 22 | Vendor Login | Seller sign-in | users, user_roles, sessions, auth_tokens | Auth |
| 23 | Vendor Dashboard | Seller KPIs | sub_orders, ledger_entries, payouts, product_reviews, products, order_items, delivery_partners, shipments | Aggregations, create payout (withdraw) |
| 24 | Vendor Product List | Seller catalog | products, product_approval_requests, categories | Search, filter, toggle active, soft delete |
| 25 | Vendor Add Product | Create listing | products + all product_* tables, tags, product_tags, files, product_approval_requests, ai_generation_usage | Transactional create, submit for review |
| 26 | Vendor Edit Product | Edit listing | same as 25 | Update, create update request |
| 27 | Vendor Order List | Seller orders | sub_orders, orders, order_items, users, payments, invoices | Filter, search, paginate, export |
| 28 | Vendor Order Details | Sub-order detail | sub_orders, order_items, orders, order_addresses, payments, shipments, sub_order_status_history, shipping_methods, users, invoices | Read, update status, edit items, print invoice |
| 29 | Vendor Order Report | Report | sub_orders, payments, mv_daily_store_sales | Aggregate, export |
| 30 | Vendor Product Report | Report | products, order_items, sub_orders, wishlist_items | Aggregate, filter stock |
| 31 | Vendor Transaction Report | Report | ledger_entries, payments, coupons, refunds, users | Aggregate, filter, export PDF/XLSX |
| 32 | Vendor Product Reviews | Reviews | product_reviews, review_replies, products, users | Read, filter, toggle visible, create reply |
| 33 | Vendor Coupon | Coupons | coupons, coupon_redemptions, users | CRUD, toggle, search, export |
| 34 | Vendor Profile | Profile | users, files, stores | Read, update |
| 35 | Vendor Change Password | Security | users, sessions, audit_logs | Update hash, revoke sessions |
| 36 | AdminDashboard | Marketplace KPIs | stores, sub_orders, ledger_entries, users, user_roles, delivery_partners, products | Aggregations |
| 37 | AdminAllOrder | All sub-orders | sub_orders, orders, users, stores, payments, invoices | Filter, search, paginate, export |
| 38 | AdminOrderReport | Report | sub_orders, ledger_entries, refunds, coupon_redemptions, payments | Aggregate, export |
| 39 | AdminEarningReports | Report | ledger_entries, payments, payouts, stores | Aggregate by period/seller |
| 40 | AdminProductReport | Report | products, order_items, wishlist_items, stores | Aggregate, monthly series |
| 41 | AdminProductStock | Stock report | products, product_variants, stock_movements, stores, categories | Filter, sort lowest first |
| 42 | AdminProductList | In-house catalog | products (store.is_in_house), categories | Filter, toggle featured/active, delete |
| 43 | AdminProductAdd | In-house create/edit | same as 25 (auto-approved) | Create, update |
| 44 | AdminProductDetails | Approval decision | product_approval_requests, products + children, stores, product_reviews, notifications, audit_logs | Approve/deny/undo, delete |
| 45 | AdminVendorProductList | Seller products & requests | products, product_approval_requests, stores | Filter by tab, toggle, delete |
| 46 | AdminVendorList | Sellers | stores, users, (counts) | Search, sort, export |
| 47 | AdminAddVendor | Create seller | users, user_roles, stores, store_tax_profiles, files, auth_tokens | Transactional create, send invite |
| 48 | AdminCustomerList | Customers | users, user_roles, orders | Filter, sort, block, soft delete, export |
| 49 | AdminCustomerReview | Reviews moderation | product_reviews, review_replies, review_attachments, products, stores, users | Filter, toggle visible, create reply |
| 50 | Design System | Reference | — (no persistence; sample data only) | — |
| 51 | ProductCard | Component | products, stores, flash_deal_items, wishlist_items, cart_items | Read |
| 52 | Order Tracking Dashboard | Fulfilment ops | sub_orders, orders, order_items, shipments, shipment_events, carriers, return_requests | Filter, bulk status update, label print |

Tables with no direct page but required by pages: `roles`, `permissions`, `role_permissions` (Admin menu "Roles & permissions"), `platform_settings`, `tax_rates`, `audit_logs`, `stock_movements`, `ledger_entries`.

## 14. Authentication and Authorization Architecture

- **Separate surfaces, one identity.** A user can be a customer and a vendor with one email. `sessions.surface` keeps Seller Hub and Admin sessions separate from storefront sessions (different cookies, shorter admin TTL).
- **RBAC:** permission checks in the API layer resolve `user_roles → role_permissions → permissions`. Seller roles are scoped to `store_id`; every seller query adds `WHERE store_id = :current_store` (and optionally Postgres RLS using `current_setting('app.store_id')`).

| Role | Key permissions |
|---|---|
| customer | own profile, addresses, cart, orders, reviews, tickets, chat |
| vendor_owner | `products.*`, `orders.read/update_status`, `coupons.*`, `reviews.reply/toggle`, `reports.read`, `payouts.withdraw`, `profile.*` — own store only |
| vendor_staff [A] | subset of vendor_owner, no payouts/password of owner |
| admin | `orders.read`, `products.approve`, `products.*` (in-house), `customers.block`, `vendors.create`, `reviews.moderate`, `reports.read` |
| master_admin | all + `roles.manage`, `settings.manage`, `customers.delete` |

- **Passwords:** argon2id (m=64 MB, t=3, p=1) or bcrypt cost ≥12; min 8 chars [C]; check against breached-password list. Changing password sets `password_changed_at` and revokes other sessions [C].
- **Tokens:** opaque refresh token in httpOnly Secure SameSite=Lax cookie; DB stores SHA-256 hash only. Access JWT ≤15 min. Remember-me 30 days [C].
- **Reset / verification / vendor invite:** single-use `auth_tokens`, 30-min (reset) / 7-day (invite) expiry.
- **OAuth:** Google, Facebook via `oauth_accounts`; link by verified email only.
- **Bot / rate limiting:** "Protected by bot detection" [C] — Turnstile/hCaptcha + Redis rate limits on login/register/reset.

## 15. Database Indexing Strategy

| Table | Index | Purpose |
|---|---|---|
| users | UQ(email); GIN trgm on (first_name ‖ ' ' ‖ last_name), phone | Admin customer search [C] |
| users | (status, created_at) | Joined-after filter |
| stores | UQ(slug); (status, created_at DESC); GIN trgm(name); (rating_avg DESC) | Directory sort/search [C] |
| products | (store_id, approval_status, is_active, deleted_at) | Seller lists, tabs |
| products | (category_id, is_active) WHERE approval_status='approved' AND deleted_at IS NULL | Category browse |
| products | GIN(search_vector); GIN trgm(name) | Header + list search |
| products | (stock_qty) WHERE deleted_at IS NULL | Stock report lowest-first [C] |
| products | (is_featured) WHERE is_featured | Home |
| products | (final_price), (created_at DESC), (rating_avg DESC), (order_count DESC) | Sorts |
| product_variants | (product_id), GIN(options) | Variant picker |
| product_approval_requests | (status, request_type, submitted_at) | Admin tabs |
| cart_items | (cart_id) | |
| orders | UQ(order_number); (customer_id, placed_at DESC) | My orders |
| sub_orders | (store_id, status, created_at DESC); (order_id); (settlement_status) WHERE settlement_status <> 'settled' | Seller list, admin filters, settlements |
| sub_orders | (status, created_at DESC) | Admin all orders tabs |
| order_items | (sub_order_id), (product_id) | Product report |
| shipments | (carrier_id, tracking_number) UQ; (sub_order_id) | Tracking lookup |
| shipment_events | (shipment_id, occurred_at) | Timeline |
| payments | (order_id); UQ(stripe_payment_intent_id) | Webhooks |
| ledger_entries | (store_id, status, available_at); (entry_type, created_at); (sub_order_id) | Wallet, reports |
| coupons | partial UQ(code) live; (store_id, is_active, expires_on) | Validation |
| product_reviews | (product_id, is_visible, created_at DESC); (store_id, created_at DESC); UQ(order_item_id) | PDP, moderation |
| conversations | (customer_id, last_message_at DESC) | Inbox |
| messages | (conversation_id, created_at) | |
| support_tickets | (user_id, status, updated_at DESC); (status, priority) | |
| notifications | (user_id, read_at, created_at DESC) | Bell badge |
| audit_logs | (entity_type, entity_id, created_at); BRIN(created_at) | |

Rules: index every FK; prefer composite indexes matching `WHERE … ORDER BY`; use partial indexes for soft-deleted and status-filtered sets; review `pg_stat_statements` monthly.

## 16. Data Normalization Strategy

- **3NF** for transactional data. Lookups (`countries`, `shipping_methods`, `carriers`, `tax_rates`, `categories`, `brands`, `tags`) referenced by FK.
- **Deliberate denormalisation (documented):**
  - Snapshots in `order_items`, `order_addresses`, `sub_orders.commission_rate` — historical truth must not change when products/addresses/rates change.
  - Counters (`products.rating_avg/review_count/order_count/units_sold/wishlist_count`, `stores.rating_avg/product_count/order_count/follower_count`, `coupons.usage_count`) — maintained by triggers or the job that writes the child row; re-computable nightly.
  - `orders` totals = sum of `sub_orders` (checked in the checkout transaction).
- **JSONB only where structure is variable:** `product_variants.options`, `product_approval_requests.changes`, `platform_settings.value`, `notifications.data`, `messages.metadata`, `audit_logs.before/after`. Never for fields that are filtered/joined in reports.

## 17. Audit Log and Activity Tracking

- **What is audited:** all admin and seller writes (product approve/deny/undo, delete, featured/active toggles, customer block/delete, vendor create, order status change, item edit, coupon CRUD, review visibility, reply, payout/withdraw, password change, settings changes), plus auth events (login, failed login, reset).
- **How:** application-level `audit_logs` insert in the same transaction as the change (captures actor, store, before/after with secrets redacted). Domain timelines stay in purpose-built tables (`sub_order_status_history`, `stock_movements`, `shipment_events`, `ledger_entries`).
- **Retention:** monthly partitions; 24 months hot, then archived to cold storage. Audit rows are never updated or deleted (revoke UPDATE/DELETE from app role).
- **Undo** ("Undo decision", "Undo" toasts [C]): implemented as a compensating write within a short grace window, itself audited.

## 18. File and Document Management Architecture

- Binaries live in object storage (S3/R2); DB holds metadata in `files`. Upload flow: API issues a presigned PUT → client uploads → API creates/validates `files` row (MIME sniff, size, dimensions/ratio) → virus scan job sets `scan_status`.
- Validation per purpose (from UI): images JPEG/PNG/WEBP(/GIF for thumbnails) ≤ 1 MB with ratio 1:1 (thumbnail, logo, avatar, gallery), 4:1 or 3:1 (cover/banner), 2:1 (meta image); TIN certificate PDF/DOC/DOCX/JPG ≤ 1 MB; preview PDF/MP4/MP3 ≤ 10 MB; ticket attachments ≤ 4 images.
- **Public** files (product, store, banner) served via CDN. **Private** files (TIN certificates, digital deliverables, invoices, data exports) served by short-lived signed URLs after permission check; deliverables only to buyers of a paid, non-refunded `order_items.is_digital` line. Products with no clean deliverable stay hidden [C].
- Orphan cleanup job deletes `files` not referenced after 24 h.

## 19. Notification Architecture

- Domain events (order placed, status changed, product approved/denied, ticket reply, payout paid, back-in-stock, price drop) are written to an **outbox** (a `notifications` row + queued email job) in the same transaction as the change.
- Workers fan out per `notification_preferences` (email via Resend/Postmark, in-app, future push/SMS).
- Header badges: `count(*) WHERE user_id=? AND read_at IS NULL AND type LIKE 'order.%'` (New orders) and `'ticket.%'` (Support tickets), cached in Redis.
- Customer is emailed on every sub-order status change [C] — `sub_order_status_history.customer_notified_at` records it.

## 20. Dashboard and Reporting Data Architecture

- **Source of truth:** `sub_orders` (volume/status), `order_items` (product sales), `ledger_entries` (money), `payments` (method split).
- **Materialized views** (schema `reporting`, refreshed every 15 min + on demand; concurrent refresh with unique index):
  - `mv_daily_store_sales(day, store_id, is_in_house, orders, gross, product_discount, coupon_discount, shipping, tax, commission, refunds, net)`
  - `mv_daily_product_sales(day, product_id, store_id, qty, amount, discount)`
  - `mv_payment_method_daily(day, store_id, method, amount, count)`
  - `mv_store_wallet(store_id, available, pending, on_hold, withdrawn, commission_total, shipping_earned, tax_collected)`
- Period presets (Today, This week, This month, This year, Overall) map to date ranges on these views. Dates bucketed in the marketplace timezone (America/New_York) [A].
- Exports (CSV/XLSX/PDF) run as background jobs for > 5,000 rows, delivered as private `files`.

## 21. Database Security Architecture

- **Least privilege DB roles:** `app_rw` (DML on app tables, no DDL, no UPDATE/DELETE on `audit_logs`/`ledger_entries` except `status`, `payout_id` via a SECURITY DEFINER function), `app_ro_reporting`, `migrator` (DDL), break-glass admin.
- **Tenant isolation:** all seller endpoints filter by `store_id`; RLS policies on `products`, `sub_orders`, `order_items`, `coupons`, `product_reviews`, `ledger_entries`, `payouts` as defence-in-depth.
- **Sensitive data:** no card PANs (Stripe tokens only); TIN encrypted with envelope encryption (KMS) in `store_tax_profiles.tin_encrypted`, only `tin_last4` shown; customer phone/email masked to sellers ("+1 •••• 4821 · p****@g**il.com" [C]) — masking in API layer, and sellers never receive raw contact via API.
- **Transport/storage:** TLS required; encryption at rest; backups encrypted.
- **PII lifecycle:** account deletion anonymises `users` (email → `deleted+<id>@invalid`, names nulled), removes addresses and wishlist, keeps orders [C].
- **Injection & integrity:** parameterised queries via ORM; CHECK constraints for enums/amounts; webhook idempotency on `stripe_*_id` unique keys.

## 22. Important SQL Queries and Examples

**Checkout — create order split by seller (single transaction)**
```sql
BEGIN;
-- lock stock for selected lines
SELECT p.id, p.stock_qty FROM products p
 JOIN cart_items ci ON ci.product_id = p.id
 WHERE ci.cart_id = $1 AND ci.is_selected FOR UPDATE OF p;

INSERT INTO orders (id, order_number, customer_id, customer_email, customer_phone, is_multi_seller,
  subtotal, product_discount_total, coupon_discount_total, shipping_total, tax_total, grand_total,
  payment_method, payment_status, delivery_code, terms_accepted_at)
VALUES ($id, nextval('orders_order_number_seq'), $customer, $email, $phone, $multi,
  $sub, $pdisc, $cdisc, $ship, $tax, $total, $method, 'pending', $code, now());

INSERT INTO sub_orders (id, order_id, store_id, part_no, shipping_method_id, subtotal, product_discount,
  coupon_discount, shipping_fee, tax_amount, total, commission_rate, commission_amount, seller_net_amount)
SELECT ... FROM computed_store_totals;   -- one row per store

INSERT INTO order_items (...) SELECT ... FROM cart_items WHERE cart_id = $1 AND is_selected;

UPDATE products p SET stock_qty = p.stock_qty - x.qty, stock_updated_at = now()
 FROM (SELECT product_id, sum(quantity) qty FROM cart_items WHERE cart_id=$1 AND is_selected GROUP BY 1) x
 WHERE p.id = x.product_id AND p.stock_qty >= x.qty;      -- row count must match, else ROLLBACK

INSERT INTO stock_movements (product_id, delta_qty, reason, sub_order_id, balance_after) ...;
DELETE FROM cart_items WHERE cart_id = $1 AND is_selected;
COMMIT;
```

**Admin all orders (one row per sub-order) with filters + keyset pagination**
```sql
SELECT o.order_number, so.part_no, so.created_at, u.first_name||' '||u.last_name AS customer,
       o.customer_phone, s.name AS store, s.is_in_house, so.total, o.payment_status, so.status
FROM sub_orders so
JOIN orders o ON o.id = so.order_id
JOIN stores s ON s.id = so.store_id
LEFT JOIN users u ON u.id = o.customer_id
WHERE ($status IS NULL OR so.status = $status)
  AND ($store IS NULL OR so.store_id = $store)
  AND ($pay IS NULL OR o.payment_status = $pay)
  AND ($from IS NULL OR so.created_at >= $from)
  AND ($q IS NULL OR o.order_number::text LIKE $q || '%' OR u.email ILIKE '%'||$q||'%')
  AND (so.created_at, so.id) < ($cursor_ts, $cursor_id)
ORDER BY so.created_at DESC, so.id DESC
LIMIT 20;
```

**Status summary tabs (admin / vendor)**
```sql
SELECT status, count(*) FROM sub_orders
WHERE ($store IS NULL OR store_id = $store) GROUP BY status;
```

**Vendor wallet**
```sql
SELECT
  sum(amount) FILTER (WHERE status='available')                    AS withdrawable,
  sum(amount) FILTER (WHERE status IN ('pending','on_hold'))        AS pending,
  -sum(amount) FILTER (WHERE entry_type='commission')               AS total_commission,
  -sum(amount) FILTER (WHERE entry_type='payout')                   AS already_withdrawn,
  sum(amount) FILTER (WHERE entry_type='shipping_income')           AS delivery_charges_earned,
  sum(amount) FILTER (WHERE entry_type='tax_collected')             AS tax_collected,
  sum(amount) FILTER (WHERE entry_type='sale')                      AS gross_sales
FROM ledger_entries WHERE account='store' AND store_id = $store;
```

**Release funds 7 days after delivery (scheduled job)**
```sql
UPDATE ledger_entries le SET status='available'
FROM sub_orders so
WHERE le.sub_order_id = so.id AND le.status='on_hold'
  AND so.status='delivered' AND so.delivered_at <= now() - interval '7 days';
```

**Admin earnings by month, in-house vs vendors**
```sql
SELECT date_trunc('month', le.created_at) AS month,
  sum(le.amount) FILTER (WHERE s.is_in_house AND le.entry_type='sale')      AS inhouse,
  -sum(le.amount) FILTER (WHERE le.entry_type='commission')                 AS commission,
  sum(le.amount) FILTER (WHERE le.account='platform' AND le.entry_type='shipping_income') AS shipping
FROM ledger_entries le LEFT JOIN stores s ON s.id = le.store_id
WHERE le.created_at >= date_trunc('year', now())
GROUP BY 1 ORDER BY 1;
```

**Stock report, lowest first**
```sql
SELECT p.product_number, p.name, s.name store, c.name category, p.stock_qty, p.stock_updated_at,
  CASE WHEN p.stock_qty = 0 THEN 'out' WHEN p.stock_qty < p.low_stock_threshold THEN 'low' ELSE 'in' END AS stock_status
FROM products p JOIN stores s ON s.id=p.store_id JOIN categories c ON c.id=p.category_id
WHERE p.deleted_at IS NULL AND p.approval_status='approved'
  AND ($store IS NULL OR p.store_id=$store) AND ($cat IS NULL OR c.path LIKE $catpath||'%')
ORDER BY p.stock_qty ASC, p.name LIMIT 20 OFFSET $off;
```

**Top customers / customer list totals**
```sql
SELECT u.id, u.first_name, u.last_name, u.email, count(o.id) orders, coalesce(sum(o.grand_total),0) spent
FROM users u JOIN user_roles ur ON ur.user_id=u.id JOIN roles r ON r.id=ur.role_id AND r.key='customer'
LEFT JOIN orders o ON o.customer_id=u.id AND o.payment_status IN ('paid','partially_refunded')
WHERE u.deleted_at IS NULL
GROUP BY u.id ORDER BY spent DESC LIMIT 5;
```

**Approve a product request**
```sql
BEGIN;
UPDATE product_approval_requests SET status='approved', decided_by=$admin, decided_at=now()
 WHERE id=$req AND status='pending';
UPDATE products SET approval_status='approved', published_at=coalesce(published_at, now()) WHERE id=$product;
INSERT INTO notifications (user_id, store_id, type, title, data) VALUES ($owner, $store, 'product.approved', $title, $json);
INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, after) VALUES ($admin,'product.approve','product',$product,$json);
COMMIT;
```

**Coupon validation**
```sql
SELECT c.* FROM coupons c
WHERE c.code = upper($code) AND c.deleted_at IS NULL AND c.is_active
  AND current_date BETWEEN c.starts_on AND c.expires_on
  AND (c.customer_id IS NULL OR c.customer_id = $user)
  AND (SELECT count(*) FROM coupon_redemptions r WHERE r.coupon_id=c.id AND r.user_id=$user) < c.limit_per_user
  AND (c.coupon_type <> 'first_order' OR NOT EXISTS (
        SELECT 1 FROM sub_orders so JOIN orders o ON o.id=so.order_id
        WHERE o.customer_id=$user AND so.store_id=c.store_id AND so.status <> 'cancelled'));
```

## 23. Data Validation and Integrity Rules

| Rule | Enforcement |
|---|---|
| Money ≥ 0, 2 decimals; totals reconcile | CHECK + checkout transaction assertion |
| `orders.grand_total = Σ sub_orders.total` | Deferred constraint trigger |
| Discount: percent ≤ 100, flat < unit_price | CHECK on products |
| Stock never negative | CHECK `stock_qty >= 0` + conditional UPDATE |
| One default address / saved card / active cart per user | Partial unique indexes |
| One pending approval request per product | Partial unique index |
| Review only after delivery, once per order item | UQ(order_item_id) + trigger checks sub_order.status='delivered' |
| Coupon expire > start; code format | CHECK |
| Store slug format & uniqueness | CHECK + UQ |
| Sub-order status transitions (pending→confirmed→processing→shipped→out_for_delivery→delivered; cancel only before shipped) | Transition table in app (`SUB_ORDER_TRANSITIONS`) + trigger `sub_orders_status_transition` |
| COD only when grand_total ≤ cod_max_amount | App (checkout). A CHECK can't read `platform_settings`, and changing the setting must not invalidate past orders |
| Customer cancellation only before `shipped` | App rule + the transition trigger (no `cancelled` after `shipped`) |
| Returns within return_window_days of delivered_at | App rule — not built yet (return flow is an open decision, §27) |
| Digital products need a clean deliverable to be active | Deferred constraint triggers on products/product_files (+ app sets `is_active=false`) |
| SEO lengths (60/160), ticket subject ≥4, description ≥20, store address ≤100 | varchar(n) + CHECK on length |
| Email / phone formats | CHECK (basic) + zod in API |
| Product video is a YouTube link | CHECK `ck_products__video_url` + zod |
| Store-scoped roles carry a store | Trigger `user_roles_store_scope` |
| Ledger is append-only (only `status`, `payout_id` change); audit rows immutable | Triggers `ledger_entries_append_only`, `audit_logs_immutable` |
| Max 8 product images, max 4 ticket attachments | Triggers `product_images_max_8`, `ticket_attachments_max_4` |

## 24. Database Migration Strategy

- Versioned migrations with Prisma Migrate or Drizzle Kit; committed to the repo, applied in CI before deploy; never edit an applied migration.
- **Expand → migrate → contract** for breaking changes (add nullable column, backfill in batches, switch reads, enforce NOT NULL, drop old).
- Create indexes `CONCURRENTLY`; add FKs `NOT VALID` then `VALIDATE`.
- Seed data: roles, permissions, role_permissions, countries, shipping_methods, carriers, tax_rates, platform_settings, Stoa Essentials store, top-level categories.
- Order of initial migration: reference → identity → files → stores → catalog → customer → cart → orders → payments/ledger → promotions → reviews → messaging → notifications → audit → reporting views.

## 25. Backup and Recovery Strategy

- Continuous WAL archiving / PITR (managed provider) with 14–30-day window; daily full snapshots retained 30 days, monthly retained 12 months, stored cross-region and encrypted.
- Targets: **RPO ≤ 5 min, RTO ≤ 1 h.**
- Quarterly restore drills into a staging project; verify ledger totals vs Stripe balance after restore.
- Stripe is the external system of record for payments; a reconciliation job can rebuild `payments`/`refunds`/`payouts` from Stripe events if needed.
- Object storage: versioning + lifecycle rules; private buckets replicated.

## 26. Performance and Scalability Recommendations

- Connection pooling (PgBouncer / Neon pooler) — essential for serverless Next.js.
- Read replica for reports and exports; materialized views for dashboards.
- Cache hot storefront reads (Home blocks, category tree, store cards, PDP) in Redis/Next.js data cache with tag invalidation on product/store updates.
- Keyset pagination for large lists (orders, products, reviews); offset only for small admin tables with page numbers.
- Partition `audit_logs`, `shipment_events`, `ledger_entries` by month once > 50 M rows.
- Move search to a dedicated engine (Meilisearch/Typesense) when catalog > ~1 M active products ("2.4M products" in copy [C]); sync via outbox.
- Counter updates via async jobs to avoid hot-row contention on popular products.
- Monitor with `pg_stat_statements`, slow-query log (>200 ms), autovacuum tuning on high-churn tables (`cart_items`, `sessions`, `notifications`).

## 27. Assumptions and Missing Requirements

### 27.1 Assumptions (needed to complete the model)

| # | Assumption | Why necessary |
|---|---|---|
| A1 | `Covet Home.html` is a bundled duplicate of Home | Packed file; logic strings identical |
| A2 | Order Tracking Dashboard ("Waypoint") is an ops view over the same order/shipment data | Different brand name; no separate entities justified |
| A3 | Marketplace timezone America/New_York; currency USD only | Prices shown in USD; address in Brooklyn |
| A4 | Product `category_id` stores the deepest chosen level | Form has optional sub/sub-sub levels |
| A5 | Order note is per seller (`cart_store_options.note`) | Cart shows note inside seller grouping; could be order-level |
| A6 | Coupons with `store_id NULL` = platform coupons | Admin has no coupon page; "Discount bearer" column implies platform-borne coupons exist |
| A7 | Deny reasons list (`policy, images, description, pricing, category, other`) | UI has a "Reason" select but options were not enumerated |
| A8 | `vendor_staff` role | PRD mentions team; no page yet |
| A9 | Tax is a single rate per region (8 % shown as "Estimated") | No tax-calculation page; real implementation may use Stripe Tax |
| A10 | Delivery verification code is per order (shared with each courier) | UserOrderDetails copy |
| A11 | Seller "Open now / Closed" = `is_on_vacation` | No business-hours UI |
| A12 | Ticket assignment to staff (`assigned_to`) | No admin ticket page exists, but tickets need an owner |
| A13 | `delivery_partners` are records, not users | Shown on dashboards; no partner app |
| A14 | Payouts released 7 days after delivery; 10 % default commission | Stated in Vendor Register and Vendor Order Details copy |

### 27.2 Missing pages / incomplete workflows

- **No admin pages for:** support ticket handling, chat hand-off queue, categories/brands management, banners/flash deals, coupons (platform), refunds/returns approval, payouts, delivery partners, settings, roles & permissions, seller application approval (count shown on dashboard, but no review screen), customer detail ("View customer").
- **No customer page for** return requests or refund status (only "Cancelled & refunded" tab); no digital-download page.
- **No seller page for** shipment entry (carrier + tracking number) — Vendor Order Details only changes status; tracking data in UserTrackOrder must come from somewhere.
- **No forgot-password / email-verification screens** (links exist).
- Delivery-partner incentive (Admin Earnings) has no defined rule.
- Fees/commission per category or per seller is unclear (column `stores.commission_rate` allows overrides).

### 27.3 Implied fields (not displayed but required)

`users.password_hash`, `email_verified_at`, `stripe_customer_id`; `stores.slug` uniqueness, `approved_at`; `products.slug`, `search_vector`, `low_stock_threshold`; `orders.ip_address`; all `*_number` sequences; `payments.stripe_payment_intent_id`; `ledger_entries.available_at`; `files.checksum_sha256`, `scan_status`.

### 27.4 Potential issues found in the UI

- **AdminProductStock** page heading reads "Product report" while breadcrumb says "Product stock" — cosmetic, but both reports must stay distinct queries.
- **Image ratio mismatch:** shop cover 4:1 in AdminAddVendor vs banner 3:1 in Vendor Register — pick one; DB stores dimensions either way.
- **Customer name model:** Register uses one "Full name", profile uses first/last — schema stores both `display_name` and `first_name`/`last_name`; registration should split or prompt later ("Finish setting up your profile" [C]).
- **Duplicate data risk:** counts shown in many places (product orders, store ratings) — keep counters trigger-maintained and re-computed nightly.
- **Order status vocabulary differs** between customer ("In progress", "Cancelled & refunded"), seller and admin tabs — one canonical `sub_orders.status` set with UI-specific groupings in code.
- `SupportTickit` file name typo (route should be `/account/support-tickets`).

## 28. Final Database Architecture Summary

- **PostgreSQL 16**, 72 tables across 15 modules, UUIDv7 keys plus human-readable numbers matching the UI.
- Central workflow: `carts → orders → sub_orders (per seller) → order_items / shipments / payments → ledger_entries → payouts`, giving every seller isolated orders, settlement and reports while customers see one order.
- Catalog supports physical and digital products, 3-level categories, variants, 4 listing languages, SEO robots controls, approvals for sellers and instant publishing for the in-house store.
- Money is append-only in `ledger_entries`, powering vendor wallet, transaction report, admin earnings and order reports from one source; Stripe stays the record for card data and balances.
- RBAC with store-scoped roles and optional RLS keeps sellers inside their store; admin actions are fully audited.

### Final quality check

| Check | Result |
|---|---|
| All 52 pages analysed | ✅ (Covet Home via its embedded logic only — see A1) |
| Every page in mapping (§13) | ✅ 52 rows |
| Persisted form fields have columns | ✅ (product form, vendor/admin vendor form, checkout, payment, address, ticket, coupon, profile, register) |
| Dropdown sources | ✅ countries, categories, brands, shipping_methods, carriers, stores, users, native PostgreSQL enums |
| Every FK targets an existing table/column | ✅ |
| No duplicate/conflicting tables | ✅ (single `files`, single `product_reviews`, single address table + order snapshot) |
| ER diagrams match §8 | ✅ |
| Assumptions separated from confirmed requirements | ✅ §27 |

## 29. Implementation Notes (as built)

The schema is implemented with **Prisma 7.10** (multi-file schema in `prisma/schema/*.prisma`, generator `prisma-client` → `src/generated/prisma`, `@prisma/adapter-pg`, URLs in `prisma.config.ts`) on **PostgreSQL 17**. Where this section and §1–§28 disagree, this section describes what exists.

### Migrations (replay from zero with `prisma migrate reset`)

| # | Migration | Contents |
|---|---|---|
| 1 | `init_extensions_enums` | `pgcrypto`, `citext`, `pg_trgm`; all 59 enum types |
| 2–9 | `identity_reference_files`, `stores`, `catalog`, `merchandising_customer_cart`, `orders_fulfilment`, `finance`, `promotions_reviews`, `messaging_system` | The 72 tables (M1–M15), FKs and Prisma-expressible indexes, one module group per migration |
| 10 | `constraints_indexes` | `prisma/sql/sequences.sql` + `constraints.sql` (62 `ck_…` CHECKs) + `indexes.sql` (partial uniques, `NULLS NOT DISTINCT` uniques, filtered and trigram indexes) |
| 11 | `generated_triggers` | `prisma/sql/triggers.sql`: generated columns, row-limit / grand-total / review / ledger / audit triggers, `audit_logs` partitioning |
| 12 | `reporting_views` | `prisma/sql/reporting.sql`: `reporting` schema, 4 materialized views, `reporting.refresh_all()` |
| 13 | `integrity_rules` | `prisma/sql/integrity.sql`: sub-order transition guard, store-scoped roles, digital deliverable, YouTube `video_url` |

The `.sql` files in `prisma/sql/` are the readable source; each migration contains a copy. Never edit an applied migration — add a new one.

### Decisions that differ from §1–§28

- **Enums:** native PostgreSQL enums (59), not `text + CHECK`. Extra enums beyond the brief: `oauth_provider`, `deny_reason` ([A7] values: policy, images, description, pricing, category, other). `cost_bearer` is shared by `refunds.borne_by` and `coupons.discount_bearer`. `product_translations.locale` uses enum `locale`; `users.locale` stays `varchar(8)`. `shipment_events.event_code` stays text (carrier codes are open-ended).
- **Ids:** UUIDv7 is generated by the app (no DB default). `updated_at` is set by Prisma `@updatedAt`, so raw SQL updates must set it themselves.
- **Sequences:** `orders_order_number_seq` starts at 100000; `support_ticket_number_seq` starts at 20000 and feeds `ticket_number DEFAULT 'TK-' || nextval(...)`. Other human numbers (`product_number`, `request_number`, `review_number`) start at 1.
- **Generated columns:** `products.final_price` = `round(unit_price − flat | unit_price × (1 − percent/100), 2)`; `products.search_vector` = name (A, english) + sku (B, simple) + description with HTML stripped (C, english), GIN-indexed. Both are read-only (Postgres rejects writes) and nullable at column level. Tags and brand are not in the vector — a generated column can't read other tables; add a trigger-maintained vector if search needs them.
- **Audit log:** stays in `public` (no separate `audit` schema yet). `audit_logs` is `PARTITION BY RANGE (created_at)` with monthly partitions `audit_logs_yYYYYmMM`, a `DEFAULT` partition, PK `(id, created_at)`, BTREE `(entity_type, entity_id, created_at)` and BRIN `(created_at)`. `create_next_audit_partition()` creates the current month + 2 ahead (idempotent) — schedule it monthly. UPDATE/DELETE blocked by trigger.
- **Indexes covered by composite uniques** are not duplicated: `product_variants(product_id)`, `cart_items(cart_id)`, `sub_orders(order_id)`, `user_roles(user_id)`, `categories(parent_id)`.
- **Reporting views** bucket days in America/New_York. `mv_store_wallet` adds `gross_sales`. Live wallet / earnings queries (`src/features/reports/queries.ts`) read `ledger_entries` directly; the views feed charts and are refreshed by `reporting.refresh_all()` (CONCURRENTLY).
- **Ledger posting at checkout** (per sub-order, status `on_hold`): store `sale` (+subtotal − product discount), `coupon_expense` (−, seller-borne), `shipping_income` (+), `tax_collected` (+), `commission` (−); platform `commission` (+). Store-side entries sum to `sub_orders.seller_net_amount`. `releaseMaturedFunds()` moves `on_hold → available` `payout_delay_days` after `delivered_at`. A withdrawal marks swept entries `paid_out` + `payout_id` and posts a negative `payout` entry; a failed payout releases them and posts the offsetting entry with status `reversed`.
- **Rules kept in the app** (not the DB): COD limit, minimum order quantity, coupon eligibility, store isolation (`getStoreScope()` / `withStore()`), soft-delete read filter (Prisma client extension in `src/lib/db.ts`), file MIME/size per purpose and image ratios (upload API — not built).

### Deferred (not implemented yet)

- Row-level security and least-privilege DB roles (§21); TRUNCATE guards on `ledger_entries` / `audit_logs`; the separate `audit` schema.
- Schedulers: `reporting.refresh_all()`, `create_next_audit_partition()`, `releaseMaturedFunds()`.
- Product description HTML sanitisation (§8.5) — needs a sanitizer library decision.
- Upload API rules (§18); return/refund approval flow and returns window; Stripe payout creation (admin "vendor withdraws"); commission reversal on refunds; platform-wide coupons ([A6]); guest checkout.
- Open decisions in §27 / CLAUDE.md §12.9 are unchanged.
