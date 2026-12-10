# Stoa Marketplace — Product Requirements Document

| | |
|---|---|
| **Product** | Stoa — multi-vendor marketplace |
| **Doc owner** | *(fill in)* |
| **Status** | Draft v1.0 — derived from the approved hi-fi designs |
| **Last updated** | 10 Dec 2026 |
| **Companion docs** | `DESIGN_SYSTEM.md` (visual spec) · `CLAUDE.md` (engineering guide) |

> Everything in this PRD is taken from the existing designs (storefront, user account, seller hub, admin console). Anything the designs do not settle is listed in **§15 Open questions** rather than assumed. Items marked **[Assumption]** need sign-off.

---

## 1. Summary

Stoa is a marketplace where many independent sellers list products under one storefront. Shoppers browse and buy from many sellers in a single cart and checkout. Orders are then **split per seller** for fulfilment and tracking. Sellers run their business from the **Seller hub**. Marketplace staff manage sellers, catalogue, orders, customers and finances from the **Admin console**. Payments go through **Stripe**, and Stoa earns a **commission** on each sale.

**Brand idea:** a *stoa* was the covered colonnade where independent merchants traded. The product should feel calm and premium, with the seller always visible.

---

## 2. Problem & goals

### Problems
- **Shoppers:** buying from independent shops means many checkouts, many accounts and patchy tracking.
- **Sellers:** small sellers need reach, payments and fulfilment tools without building their own store.
- **Operator:** running a marketplace means vetting sellers, moderating the catalogue, settling payouts and keeping stock and quality under control.

### Goals
| # | Goal | Success metric (target to confirm) |
|---|---|---|
| G1 | One checkout for many sellers | Checkout conversion; share of orders with 2+ sellers |
| G2 | Clear accountability per seller | Every product, cart line, order and review names its seller (100%) |
| G3 | Sellers can self-serve | Time from vendor registration to first approved product; seller weekly active rate |
| G4 | Operator control and visibility | Approval queue time; low-stock alerts acted on; payout failure rate |
| G5 | Trust | Review volume and average rating; refund/return rate; support ticket resolution time |

### Non-goals (v1)
- Native mobile apps (the web app is responsive down to 390px).
- Multi-currency and multi-language (all designs use USD, `en-US`).
- Running a delivery fleet (Stoa assigns third-party delivery partners).
- Physical POS hardware (the "POS" nav item exists but has no design yet — see §15).

---

## 3. Users & roles

| Role | Description | Surface |
|---|---|---|
| **Guest** | Browses, searches, adds to cart | Storefront |
| **Customer** | Registered shopper: checkout, orders, wishlist, addresses, chat, support | Storefront + `/account` |
| **Vendor (seller)** | Owns a store: products, orders, coupons, reviews, reports, payouts | Seller hub `/vendor` |
| **Vendor team member** | Staff on a seller account ("Team members" under Settings) | Seller hub (permissions TBD) |
| **Admin** | Marketplace staff with scoped permissions ("Roles & permissions") | Admin console `/admin` |
| **Master admin** | Full access, including roles and settings | Admin console |
| **Delivery partner** | Courier assigned to seller orders; rated; can withdraw earnings | Managed in admin/vendor (no partner app designed) |
| **Stoa Assist (AI agent)** | First-line support for customers and staff; opens tickets when it can't help | Storefront, account, dashboards |

### Personas
- **Maya, shopper:** buys a dress, a smartwatch and skincare from three sellers in one order. She wants one payment and one place to track three packages.
- **Owen, seller ("Marlow & Finch"):** lists leather goods, ships daily, checks earnings weekly and runs coupons for holidays.
- **Elena, master admin:** approves new sellers and products, watches low stock, settles payouts and handles escalations.

---

## 4. Scope overview

| Area | Designed pages |
|---|---|
| **Storefront** | Home, Category, Product detail (+ quick-view modal), All stores, Vendor store, Cart (+ mini-cart popup), Checkout, Payment, Order success, Login, Register |
| **Customer account** | Dashboard/Profile, My orders, Order details, Track order, Order tracking dashboard, Wishlist, Addresses, Chat with vendor, Support tickets; empty-state pages for Restock requests, Wallet, Loyalty, Inbox, Refer & earn, Coupons |
| **Seller hub** | Login, Register, Dashboard, Product list, Add product, Edit product, Order list, Order details, Product reviews, Coupons, Order report, Product report, Transaction report, Profile, Change password |
| **Admin console** | Dashboard, All orders, Product list, Add product, Product details, Vendor product requests, Customer list, Customer reviews, Vendor list, Add vendor, Earning report, Order report, Product report, Product stock |

Nav items **without designs yet** are listed in §13 (Phase 2+).

---

## 5. Core concepts & business rules

### 5.1 Marketplace model
- **Seller attribution:** every product belongs to exactly one store. In-house products belong to **"Stoa Essentials"**, which is shown like any other seller and marked "(in-house)" in admin filters.
- **Seller visibility:** the seller name, with a store icon, appears on product cards, product rows, search suggestions, cart lines, order lines, reviews, reports and admin tables.
- **Commission:** Stoa takes a percentage of each seller sale. The design uses **10%** **[Assumption: global default; per-seller or per-category overrides TBD]**.

### 5.2 Orders
- A **customer order** (e.g. `#100196`) contains one or more **seller sub-orders**. Each sub-order has its own status, tracking and delivery partner.
- **Order status lifecycle** (seller and admin nav):
  `Pending → Confirmed → Packaging → Out for delivery → Delivered`
  Exception states: `Returned`, `Failed to deliver`, `Canceled`.
  The customer view uses friendlier labels: Processing, Confirmed, Shipped, Delivered.
- **Refunds:** customers raise refund requests; sellers and admins see them under "Refund requests". Refunds go to the original payment method or the **wallet** **[Assumption — confirm]**.

### 5.3 Pricing, shipping & tax (from Checkout)
| Rule | Value |
|---|---|
| Currency | USD, `$1,234.56` |
| Shipping methods | Standard **$4.99** (3–5 business days) · Express **$12.99** (1–2 business days) · Pickup point **$0** (ready in 24 h) |
| Free delivery | Orders over **$50** "from participating sellers" |
| Sales tax | **8%** flat in the prototype **[Assumption — production should use Stripe Tax or an address-based calculation]** |
| Shipping per seller vs per order | **Open** — see §15 |

### 5.4 Payments
- Stripe handles all payments.
- Methods shown in admin reports: **Card**, **Apple Pay & Google Pay**, **Bank debits (ACH)**.
- Seller payouts go through Stripe (Connect assumed) — "Payouts · Stripe" in seller settings and "Vendor withdraws" in admin.
- Payout statuses: **Pending, Completed, Failed**.

### 5.5 Catalogue & moderation
- Product statuses: **Active, Pending, Rejected** (plus Inactive or Draft for unpublished items).
- Vendor products need **admin approval** before they go live, through four queues: **New product requests, Update requests, Approved, Denied**.
- Stock levels: **Out of stock** (0), **Low stock** (≤ 10), **In stock** (> 10).
- Variants: products have options such as colour and size (e.g. "Ivory · 45 mm", "Size 4T · Navy").

### 5.6 Loyalty, wallet, referrals, coupons (account copy)
- **Loyalty:** 1 point per $1 spent with any seller; **1,000 points = $10 off**.
- **Wallet:** refunds and store credit; applied automatically at checkout across sellers.
- **Refer & earn:** "Give $10, get $10" when a friend places a first order.
- **Coupons:** seller-specific or Stoa-wide; collected coupons apply automatically at checkout.
- **Restock requests:** "Notify me" on a sold-out product sends an email when the seller restocks.

---

## 6. Functional requirements — Storefront

Priority: **P0** = launch-blocking, **P1** = launch-desirable, **P2** = later.

### 6.1 Global header & navigation (P0)
- Utility bar: free-delivery message, Sell on Stoa, Track an order, Help center, phone.
- Logo, then search with a category scope, then wishlist (with count), account, and cart (with item count and running total).
- Category row: All categories (mega menu), Home, Brands, Offers, All sellers, Seller zone, Become a seller.
- Mega menu with 10 top-level categories and nested subcategories.
- **Search suggestions:** live results show a thumbnail, product name, "by {seller}" and the price. The empty state reads "No results for '…'" with guidance.
- **Acceptance:** search returns products **and** sellers; selecting a suggestion opens the product; the cart total updates immediately after add-to-cart, with a "bump" animation.

### 6.2 Home (P0)
- Hero slider; mega-nav sidebar on wide screens.
- Flash deals with a live countdown and a "% claimed" bar.
- Featured products, latest, new arrivals, best selling and top rated (in tabs).
- Category rails (e.g. "Women's Fashion — From 340 boutiques").
- Featured sellers: initials avatar, location, rating, review count, product count.

### 6.3 Category / listing (P0)
- Filters: type and subcategory, brand, price range (to $500), rating.
- Quick filters: All, On sale, Rated 4.7★+, Under $100.
- Sort: Recommended, Newest, Price low→high, Price high→low, Top rated, Most reviewed.
- Grid of ProductCards: seller, name, rating, price, compare-at price, discount badge, wishlist, add to cart, quick view.
- **Acceptance:** filters, sort and page are kept in the URL; the empty result shows a reset action.

### 6.4 Product detail & quick view (P0)
- Gallery (several views), variant pickers (e.g. colour swatches, size), quantity, add to cart, wishlist.
- Seller block linking to the store.
- Ratings summary and reviews (name, date, rating, variant bought, title, body).
- Similar products.
- Out of stock: "Notify me" creates a restock request (P1).
- The quick-view modal opens from any ProductCard with a reduced version of this page.

### 6.5 Stores (P1)
- **All stores:** store cards (initials, tagline, city, categories, rating, reviews, product count, open/closed, brands, "since" year).
- **Vendor store page:** store header, store products with the same filters as listing, store info and reviews.

### 6.6 Cart (P0)
- Lines are **grouped by seller**: each line shows its variant and quantity, with remove and save-for-later controls.
- Mini-cart popup on add-to-cart.
- Totals: subtotal, shipping estimate, tax, total; progress towards free delivery.
- **Acceptance:** guest carts persist through login (merge); quantity is capped at available stock.

### 6.7 Checkout & payment (P0)
- Steps: **Address → Shipping method → Payment → Review**.
- Address: choose a saved address or add one (validated).
- Shipping method per §5.3.
- Payment through Stripe (card, Apple Pay, Google Pay, ACH where supported). Wallet credit and coupons apply automatically.
- **Order success page:** order number, sub-orders by seller, expected delivery dates, and links to track each package.
- **Acceptance:** payment is confirmed server-side (Stripe webhook) before the order is created; failed payments keep the cart; duplicate submissions are idempotent.

### 6.8 Auth (P0)
- Customer login and register (email + password). Social login **[Open]**.
- Password reset by email.
- Separate vendor login and registration (§8.1).

---

## 7. Functional requirements — Customer account

Account navigation: Profile info · My orders · Restock requests · Wishlist · My wallet · Loyalty points · Inbox · My addresses · Support tickets · Refer & earn · Coupons · Track order.

| Feature | Requirements | Pri |
|---|---|---|
| **Profile** | Avatar, first/last name, email, phone, password change. Validation with inline errors. | P0 |
| **My orders** | List of orders (ID, date, total, payment method). Each order expands into seller sub-orders with item summary, amount and status. Filter by status. | P0 |
| **Order details** | Items by seller, addresses, payment, totals, status timeline, invoice download, contact seller, request refund/return. | P0 |
| **Track order** | Per-package timeline (Confirmed → Packaging → Out for delivery → Delivered), delivery partner, estimated date. The order tracking dashboard shows all active packages. | P0 |
| **Wishlist** | Saved products from any seller; move to cart; remove. Price-drop notification (P2). | P0 |
| **Addresses** | CRUD; set a default for shipping and billing. | P0 |
| **Chat with vendor** | Threaded chat with a seller, linked to an order or product; attachments; unread counts. | P1 |
| **Support tickets** | List and create tickets (subject, category, order, message, attachments); status; replies. Stoa Assist answers first and escalates to a ticket. | P1 |
| **Restock requests** | List of "Notify me" subscriptions; cancel. | P1 |
| **Wallet** | Balance and transaction history; auto-applied at checkout. | P1 |
| **Loyalty** | Points balance, history, redemption at checkout. | P2 |
| **Inbox** | Notifications (delivery updates, Stoa Assist answers). | P1 |
| **Refer & earn** | Invite link; referral status; credit on first order. | P2 |
| **Coupons** | Collected coupons; auto-apply. | P1 |

Every page has loading, empty (with a helpful call to action), and error states with retry.

---

## 8. Functional requirements — Seller hub

Rail: Home · Products · Orders · Reviews · Marketing · Reports · Delivery · Settings.

### 8.1 Onboarding (P0)
- **Vendor registration:** owner details, store details (name, address, logo/banner), business and tax info, payout setup (Stripe onboarding), acceptance of terms.
- New vendors start as **Pending** until an admin approves them. Admins can also create vendors directly (§9.5).
- The **Setup guide** card in the sidebar tracks onboarding progress (e.g. "38% complete").

### 8.2 Dashboard (P0)
- Period switch (overall, today, this week, this month, this year).
- KPIs: earnings, orders, products, pending payouts; order status breakdown.
- Earnings chart; top-rated products; top-selling products; delivery partners with ratings.

### 8.3 Products (P0)
- **List:** search, filter (category, status, stock), sort, pagination, CSV export, bulk actions; columns for product, SKU, price, stock, status and approval state.
- **Add/Edit:** name, description, category, brand, images (multiple), price, compare-at price, discount, stock, SKU, variants, shipping weight/dimensions, tags, SEO. Save as draft or submit for review.
- Edits to live products create an **Update request** for admin review **[Assumption — confirm which fields need re-approval]**.
- Bulk import (CSV) — P2. Inventory view — P1.

### 8.4 Orders (P0)
- List with status tabs (All, Pending, Confirmed, Packaging, Out for delivery, Delivered, Returned, Failed to deliver, Canceled), search, date filter and export.
- **Order details:** customer, shipping address, items, totals, commission and net earnings; status changes along the lifecycle; assign a delivery partner; print invoice or packing slip; refund handling.
- **Acceptance:** sellers only ever see their own sub-orders; status changes notify the customer.

### 8.5 Reviews (P1)
- Product reviews list (rating, customer, product, date, text); filter by rating and product; reply publicly; report abuse. Customer questions — P2.

### 8.6 Marketing — Coupons (P1)
- Create, edit and deactivate coupons: code, type (percentage or fixed), value, minimum purchase, maximum discount, start and end dates, usage limits (total and per customer), applicable products. Coupon details view with usage stats.
- Clearance sale — P2.

### 8.7 Reports (P1)
- **Transactions:** payouts, commissions, refunds; filters; export.
- **Product report:** sales, revenue, stock and rating per product.
- **Order report:** order volume over time; status breakdown.
- Tax report — P2.

### 8.8 Settings (P0/P1)
- Profile information; change password (P0).
- Store profile, payouts (Stripe), team members, policies (P1).

---

## 9. Functional requirements — Admin console

Rail: Home · Orders · Catalog · People · Marketing · Reports · Settings.

### 9.1 Dashboard (P0)
- KPIs (orders, sales, sellers, customers), order status overview, earnings chart, top sellers and products, recent orders, pending approvals.

### 9.2 Orders (P0)
- **All orders:** every customer order and seller sub-order. Filters: status, seller, customer, date, payment. Search, export, pagination; mobile card layout.
- Status views matching the lifecycle; **Refund requests** queue with approve and reject actions.

### 9.3 Catalog (P0)
- **In-house products:** list, add, details (shared product form with the seller hub).
- **Vendor products:** approval queues for New, Update, Approved and Denied. Approve, or deny with a required reason, which notifies the seller.
- **Product details:** full product data, seller, stock, sales, reviews; admin actions (activate, deactivate, feature, delete with confirmation).
- Limited stock, restock requests, bulk import — P1/P2.
- Categories, brands, attributes, gallery — P1 (not yet designed).

### 9.4 Customers (P0)
- **Customer list:** name, contact, orders, total spent, joined date, status (active or blocked); search, filter, export; view and block.
- **Customer reviews:** moderate reviews across all sellers (approve, hide, delete); filter by rating, seller, product.
- Wallet, wallet bonus, loyalty, subscribers — P2.

### 9.5 Vendors (P0)
- **Vendor list:** store, owner, contact, products, orders, earnings, rating, status (Active, Pending, Suspended); approve, suspend, view.
- **Add new vendor:** owner (first and last name, phone with country code), account (email, password, confirm), shop (name, address, logo, banner), business (TIN and expiry, certificate). Inline validation.
- **Vendor withdraws:** payout requests with approve, reject and mark-paid actions — P1.

### 9.6 Delivery, Team, Support (P1–P2, not designed)
- Delivery partners (list, add, withdraws, emergency contacts).
- Employees, roles and permissions.
- Support tickets, AI support agent configuration, contact-form inbox.

### 9.7 Reports (P0/P1)
Every report page has a filter panel (draft → Apply/Reset), summary cards, chart(s), a data table with sort, search and pagination, and CSV export of the filtered set.

| Report | Contents |
|---|---|
| **Earnings** | Total earnings, pending payouts, commission, refunds; earnings over time (this year / month / week / last year); split by payment method; vendor payout history (Pending, Completed, Failed). |
| **Order report** | Total, delivered, returned, canceled; order volume chart; orders table (seller, customer, amount, status). |
| **Product report** | Total, active, inactive, out of stock; status doughnut; performance table (seller, SKU, sales, revenue, rating). Tabs: All products · Product stock · Wishlisted products. |
| **Product stock** | Chips for All / Out of stock / Low stock (≤ 10) / In stock; filters for seller, category and sort (stock low↔high, recently updated); table (product + seller, category, last stock update, current stock, status). |
| Transactions, tax reports | P2 (not designed). |

### 9.8 Settings (P1, not designed)
Business setup, Stripe payments configuration, roles and admins, policies.

---

## 10. Notifications

| Event | Customer | Seller | Admin |
|---|---|---|---|
| Order placed | Email + inbox | Email + dashboard badge | Dashboard badge |
| Sub-order status change | Email + inbox | — | — |
| Payment failed | On-screen | — | Report |
| Product submitted / approved / denied | — | Email + in-app | Queue count |
| Vendor registered / approved | — | Email | Queue count |
| Low stock (≤ 10) / out of stock | — | In-app | Stock report |
| Restock | Email (to requesters) | — | — |
| Payout completed / failed | — | Email | Report |
| New review / chat message / ticket reply | Inbox | In-app | — |

In-app header badges: notifications (red count) and new orders (dark count).

---

## 11. Non-functional requirements

| Area | Requirement |
|---|---|
| **Responsive** | Fully usable from 390px to 1440px+. Dashboard sidebar becomes a drawer below 1024px; tables become cards below 640px (see `DESIGN_SYSTEM.md` §6). |
| **States** | Every data view implements Loading (skeleton), Empty, Error (retry) and Default. |
| **Performance** | Core Web Vitals "good" on storefront pages (LCP < 2.5s, INP < 200ms, CLS < 0.1). Server-rendered listing and product pages. Paginated tables (10–25 rows). |
| **Accessibility** | WCAG 2.2 AA: contrast ≥ 4.5:1, keyboard navigation, visible focus, ARIA roles as specified, 44px touch targets. |
| **SEO** | Server-rendered storefront; metadata and Open Graph per product, category and store; product structured data; sitemap. |
| **Security** | Role-based access enforced server-side; vendors can only access their own data; Stripe handles card data (PCI SAQ-A); CSRF and rate limiting on auth; emails masked in UI (`e****@stoa.market`). |
| **Data integrity** | Money stored as integer cents; idempotent checkout and webhooks; stock reserved at payment confirmation. |
| **Auditability** | Admin actions (approve, deny, suspend, refund, payout) logged with actor and timestamp. |
| **Exports** | CSV export of the current filtered dataset on every table. |
| **Localization** | `en-US`, USD only in v1; formatting centralised so it can be localized later. |

---

## 12. Data model (high level)

```
User (id, role[customer|vendor|vendor_staff|admin], name, email, phone, status)
Store (id, owner_id, name, slug, tagline, city, logo, banner, rating, status[pending|active|suspended], tin, since, stripe_account_id, commission_rate?)
Product (id, store_id, name, slug, description, category_id, brand_id, price, compare_at, status[draft|pending|active|inactive|rejected], approval_type[new|update], sku, stock, rating, review_count)
ProductVariant (id, product_id, options{color,size…}, sku, price, stock)
Category (id, parent_id, name, icon) · Brand (id, name)
Cart / CartItem (user_or_session, variant_id, qty)
Order (id, number, customer_id, totals, payment_method, payment_status, created_at)
SubOrder (id, order_id, store_id, status, shipping_method, delivery_partner_id, tracking, subtotal, commission, net)
OrderItem (sub_order_id, variant_id, qty, unit_price)
Address (user_id, type, fields, is_default)
Review (id, product_id, store_id, user_id, rating, title, body, variant, status, created_at)
Coupon (id, store_id|null, code, type, value, min_purchase, max_discount, starts_at, ends_at, limits)
Payout (id, store_id, amount, status[pending|completed|failed], period)
Refund (id, sub_order_id, amount, reason, status)
WalletTransaction · LoyaltyTransaction · Referral
RestockRequest (user_id, variant_id)
ChatThread / ChatMessage (customer_id, store_id, order_id?)
SupportTicket / TicketMessage
DeliveryPartner (id, name, company, rating, deliveries)
Notification · AuditLog
```

---

## 13. Release plan

| Phase | Scope |
|---|---|
| **Phase 0 — Foundation** | Next.js app, design tokens and shared components (`DESIGN_SYSTEM.md`), app shells, auth and roles, database, Stripe sandbox. |
| **Phase 1 — MVP (P0)** | Storefront browse, search, product, cart, checkout, payment, order success. Customer profile, orders, tracking, wishlist, addresses. Seller registration, dashboard, products, orders, profile. Admin dashboard, orders, catalogue and approvals, customers, vendors, reports (earnings, orders, products, stock). |
| **Phase 2 — Engagement (P1)** | Stores pages, chat with vendor, support tickets and Stoa Assist, restock notifications, wallet, coupons (seller + checkout), seller reviews and reports, refunds flow, vendor withdraws, delivery partners, inbox. |
| **Phase 3 — Growth (P2)** | Loyalty, referrals, flash deals admin, banners, bulk import, tax reports, POS, team and roles, settings UI, clearance sales, customer questions. |

---

## 14. Acceptance criteria (cross-cutting)

1. All P0 pages match the designs at 390, 768, 1024 and 1440px.
2. A guest can add items from 3 sellers, sign up, pay with a Stripe test card, and see 3 trackable sub-orders.
3. Each seller sees only their own sub-order; changing its status updates the customer's tracking page.
4. A new vendor product goes live only after admin approval; a denial notifies the seller with the reason.
5. Report filters, tables and CSV exports agree with each other for the same filter set.
6. Every list or report shows the correct Loading, Empty and Error states.
7. No hard-coded colours or spacing outside the token system.

---

## 15. Open questions

| # | Question | Why it matters |
|---|---|---|
| Q1 | Is shipping charged **per seller sub-order** or **once per order**? Does "free over $50" apply per seller? | Checkout totals, seller payouts |
| Q2 | Is the 10% commission global, per category or per seller? Is it calculated on product price only, or including shipping? | Earnings reports, payouts |
| Q3 | How is tax calculated (Stripe Tax, flat rate, marketplace-facilitator rules)? | Legal compliance |
| Q4 | Payout schedule (weekly, on request) and hold period after delivery? | Vendor withdraws, cash flow |
| Q5 | Which product edits require re-approval (Update requests)? | Seller friction vs. moderation |
| Q6 | Return and refund window and who pays return shipping? | Refund flow, policies |
| Q7 | Do delivery partners get their own app or login, or are they managed only by sellers and admins? | Scope of the Delivery section |
| Q8 | Stoa Assist: which AI provider, which data it can access, and its escalation rules? | Support architecture |
| Q9 | Social login and guest checkout — required for launch? | Conversion |
| Q10 | Backend choice (database, ORM, auth provider, hosting, email service, file storage)? | Not visible in the designs |
| Q11 | Vendor team member permissions? | Seller hub access control |
| Q12 | Is POS (in-store sales) in scope at all? | Nav item exists in both dashboards |

---

## Appendix A — Design reference

All screens are in the design project as `.dc.html` files. `CLAUDE.md` §11 maps each one to its route. Visual rules, components and breakpoints are in `DESIGN_SYSTEM.md`.
