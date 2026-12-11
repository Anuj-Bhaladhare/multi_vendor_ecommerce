# FINAL PROMPT — Build the Stoa Marketplace

You are working in the existing Stoa multi-vendor marketplace repository. Build the application represented by the designs in `src/designs/`. This is a whole-marketplace implementation task—not an authentication-only task. Implement the designed storefront, customer account, seller hub, admin console, and their shared components and flows.

Work in small, verifiable phases. Inspect the repository before changing it, follow its actual stack and existing patterns, and verify each phase before continuing. Do not stop after writing a plan: implement the work. Stop and ask only when a necessary product or infrastructure decision cannot be resolved from the repository, PRD, or designs.

## 1. Read the actual project references first

Before coding:

1. Read `CLAUDE.md`, `docs/PRD.md`, `package.json`, `next.config.ts`, `tsconfig.json`, and the existing `src/app/` tree.
2. Read `src/designs/Design System.dc.html` and `src/designs/stoa-tokens.css`. The design-system reference is in `src/designs/`; do not assume there is a root or `docs/DESIGN_SYSTEM.md`.
3. Inspect the relevant individual design files before implementing each page. The files are the visual source of truth for page-specific layout, content, responsive behavior, and interactions. Use `docs/PRD.md` and `CLAUDE.md` for product behavior and route guidance.
4. The project currently uses Next.js 16.5.1, React 19.3.1, TypeScript, and Tailwind CSS 4.3.3. The current package manifest does **not** include Prisma, MySQL, Auth.js, Zod, Stripe, a component library, or the other packages mentioned in the earlier auth-only prompt. Do not claim they are installed or silently add them.
5. The app currently lives under `src/app/`. Preserve the existing App Router and repo conventions; do not move the app or create a competing project structure.

## 2. Design references and intended routes

Use the exact existing filenames below, including spaces, singular/plural forms, and spelling. Do not refer to guessed names such as `login_dc.html`; the actual files use the names listed here.

### Shared design references and storefront

| Design file in `src/designs/` | Intended use |
|---|---|
| `Design System.dc.html` and `stoa-tokens.css` | Brand tokens, typography, spacing, components, and visual rules |
| `ProductCard.dc.html` | Shared product-card variants and skeleton |
| `Home.dc.html` | Storefront home `/` |
| `Covet Home.html` | Additional/alternate home reference; inspect and compare with `Home.dc.html`. Keep the product branded as Stoa per the PRD unless the owner explicitly directs otherwise. Do not create a second home route just because this file exists. |
| `Category Page.dc.html` | Category/listing `/category/[slug]` |
| `Product Detail.dc.html` | Product detail `/product/[id]` |
| `All Stores.dc.html` | Store directory `/stores` |
| `Vendor Store.dc.html` | Seller storefront `/stores/[slug]` |
| `Cart.dc.html` | Cart `/cart` |
| `Checkout.dc.html` | Checkout `/checkout` |
| `Payment.dc.html` | Payment `/checkout/payment` |
| `Order Success.dc.html` | Order confirmation `/order-success` |
| `Login.dc.html` | Customer login `/login` |
| `Register.dc.html` | Customer registration `/register` |

### Customer account

These pages belong under `/account`. Use this consistent route map unless the existing app already has an established equivalent:

| Design file in `src/designs/` | Intended page |
|---|---|
| `User Dashboard.dc.html` | `/account` — customer account dashboard/profile |
| `UserOrder.dc.html` | `/account/orders` |
| `UserOrderDetails.dc.html` | `/account/orders/[id]` |
| `UserTrackOrder.dc.html` | `/account/orders/[id]/track` |
| `Order Tracking Dashboard.dc.html` | `/account/track` — overview of active order tracking |
| `UserWishlist.dc.html` | `/account/wishlist` |
| `UserAddress.dc.html` | `/account/addresses` |
| `UserChat.dc.html` | `/account/chat` |
| `SupportTickit.dc.html` | `/account/support` — preserve the filename spelling, but use clear user-facing copy such as “Support tickets” |

### Seller hub (`/vendor`)

| Design file in `src/designs/` | Intended route |
|---|---|
| `Vendor Login.dc.html` | `/vendor/login` |
| `Vendor Register.dc.html` | `/vendor/register` |
| `Vendor Dashboard.dc.html` | `/vendor` |
| `Vendor Product List.dc.html` | `/vendor/products` |
| `Vendor Add Product.dc.html` | `/vendor/products/new` |
| `Vendor Edit Product.dc.html` | `/vendor/products/[id]/edit` |
| `Vendor Order List.dc.html` | `/vendor/orders` |
| `Vendor Order Details.dc.html` | `/vendor/orders/[id]` |
| `Vendor Product Reviews.dc.html` | `/vendor/reviews` |
| `Vendor Coupon.dc.html` | `/vendor/coupons` |
| `Vendor Order Report.dc.html` | `/vendor/reports/orders` |
| `Vendor Product Report.dc.html` | `/vendor/reports/products` |
| `Vendor Transaction Report.dc.html` | `/vendor/reports/transactions` |
| `Vendor Profile.dc.html` | `/vendor/profile` |
| `Vendor Change Password.dc.html` | `/vendor/password` |

### Admin console (`/admin`)

| Design file in `src/designs/` | Intended route |
|---|---|
| `AdminDashboard.dc.html` | `/admin` |
| `AdminAllOrder.dc.html` | `/admin/orders` |
| `AdminProductList.dc.html` | `/admin/products` |
| `AdminProductAdd.dc.html` | `/admin/products/new` |
| `AdminProductDetails.dc.html` | `/admin/products/[id]` |
| `AdminVendorProductList.dc.html` | `/admin/vendor-products` with the designed request-status views/tabs |
| `AdminCustomerList.dc.html` | `/admin/customers` |
| `AdminCustomerReview.dc.html` | `/admin/reviews` |
| `AdminVendorList.dc.html` | `/admin/vendors` |
| `AdminAddVendor.dc.html` | `/admin/vendors/new` |
| `AdminEarningReports.dc.html` | `/admin/reports/earnings` |
| `AdminOrderReport.dc.html` | `/admin/reports/orders` |
| `AdminProductReport.dc.html` | `/admin/reports/products` |
| `AdminProductStock.dc.html` | `/admin/reports/stock` |

Do not invent complete pages for nav items that have no design. The PRD identifies POS, refunds, team and roles, support administration, settings, and several other features as not designed or later scope. Implement only what the supplied designs and requested scope support; use a clear placeholder only if an existing route or interaction requires it.

## 3. Product and visual rules

- The product is **Stoa**, a multi-vendor marketplace. Maintain the three surfaces and their distinct shells: shopper storefront, seller hub, and admin console.
- A product must always show its seller/store name. A single cart can include multiple sellers; orders are split into seller sub-orders for fulfilment and tracking.
- Stripe is the intended payment provider. Do not collect or store card details in the app.
- Treat `src/designs/stoa-tokens.css` as the source for Stoa visual tokens. Integrate its tokens into the existing Tailwind 4/CSS setup and map semantic/shadcn-style variables to those tokens. Use the specified fonts (Bricolage Grotesque, Instrument Sans, JetBrains Mono) in a way compatible with the existing Next.js setup.
- Use tokens for colors, spacing, radii, shadows, and motion. Do not introduce arbitrary hardcoded colors or unrelated styling systems. Jade is for brand/actions/active states; saffron is reserved for deals.
- Translate the DC HTML into accessible React/TSX; the source markup is not a React implementation. Convert `{{ }}`, `<sc-if>`, `<sc-for>`, `DCLogic`, and preview-only handlers into typed React props/state and real application behavior. Do not copy the DC runtime, demo credentials, fake timer-based authentication, or static design-file links into the app.
- Reuse shared components, especially shells, product cards, seller tags, status badges, data tables, form controls, empty/error states, and report patterns. Follow existing project structure where it exists; adapt the proposed structure in `CLAUDE.md` rather than duplicating page-specific shells.
- Server Components by default. Keep client components limited to interactive UI. Use `next/link` and `next/image` where appropriate, and preserve accessibility, keyboard behavior, visible focus, and labeled controls.
- Support the design breakpoints: verify at 390, 768, 1024, 1280, and 1440 px. Dashboard navigation becomes a drawer below 1024 px; dense tables become mobile cards below 640 px.
- Every data view must account for Default, Loading, Empty, and Error states. Use the designs’ specific state variants where they exist; errors must be visible and retryable when appropriate.

## 4. Data, backend, and authentication constraints

- Inspect the current code and dependencies before selecting persistence, authentication, payment, form, or UI libraries. The PRD explicitly leaves database, ORM, auth provider, hosting, email, and file storage open. Do not assume MySQL, Prisma, Auth.js, or that credentials/environment variables already exist.
- Do not add dependencies, create new top-level folders, or choose infrastructure without first checking whether the repository already provides a solution. If a necessary choice is not already established, ask before committing to it.
- Until a real backend is configured, use typed mock data behind clear domain/API boundaries, following the repo guidance. Make the UI functional against those boundaries without pretending a payment, email, file upload, or persisted write succeeded when it did not.
- Keep money as integer cents internally and format it at the UI boundary in USD. Use URL search parameters for shareable list filters, sorting, tabs, and pagination where appropriate.
- If implementing persistence, validate every mutation server-side, enforce ownership and role checks on the server, and never trust middleware or client-side guards alone.
- Authentication must support distinct CUSTOMER, VENDOR, and ADMIN roles with appropriate post-login destinations and server-enforced access. Vendor/store onboarding is pending until approved; pending or suspended vendors must not access approved-vendor capabilities. Admin accounts are seeded/managed securely rather than publicly registered.
- Preserve the PRD’s one-user-with-role and associated store/vendor model if a database is added. Do not treat the original auth prompt’s proposed schema, adapter, session strategy, seed credentials, or installed dependencies as project facts.
- Never store or log plaintext passwords, expose secrets to client components, or print real credentials. Do not add demo credentials to login pages.
- Follow the PRD’s Stripe requirement for real payments. If Stripe/backend configuration is not present, build only the safe integration boundary and clearly communicate what configuration is required; do not simulate successful payment.

## 5. Marketplace behavior to preserve

Use the detailed requirements in `docs/PRD.md`. At minimum, preserve these cross-page rules:

- Customer order views represent a parent order with seller-specific sub-orders, statuses, and tracking.
- Vendors only see and mutate their own store’s products, orders, reports, and settings.
- Admins can manage marketplace-wide products, seller approvals, vendors, customers, and reports.
- Vendor product submissions and applicable updates pass through admin review; denied requests include a reason.
- Listing state (search, filters, sort, tabs, pagination) should be consistent with the URL when the design supports it.
- Cart and checkout show seller attribution and multi-seller grouping. Checkout/payment must not claim success until a real server-verified payment completes.
- Reports use consistent filtered data for summary cards, charts, tables, and CSV export.
- Keep PRD values and status vocabularies consistent (USD, seller order statuses, stock status thresholds, coupon/payout labels). Treat any PRD item marked `[Assumption]` or `Open` as unresolved product policy, not a confirmed implementation rule.

## 6. Implementation sequence and verification gates

Complete these phases in order. For each phase, inspect relevant designs and existing code, implement the phase, run the smallest relevant checks, fix failures caused by the change, then continue.

### Phase 0 — Repository and design foundation

- Confirm actual scripts, app structure, TypeScript settings, Tailwind setup, and installed packages.
- Integrate the Stoa tokens and typography without introducing a second styling system.
- Establish or refine shared storefront, vendor, and admin shells and navigation.
- Build reusable primitives/components needed by the supplied designs; do not build a generic component library unrelated to them.
- Verify the home route and shell render and run the relevant lint/type/build checks.

### Phase 1 — Storefront and shared commerce

- Implement the home, category, product detail, stores directory/storefront, cart, checkout, payment, order-success, login, and registration designs.
- Build the shared ProductCard and related seller/price/rating/cart interactions once and reuse them.
- Include responsive behavior, loading/empty/error states, and accessible interactions.
- Verify navigation, filters where designed, multi-seller cart grouping, and checkout state without claiming unconfigured backend/payment behavior.

### Phase 2 — Customer account and authentication

- Implement every customer-account design listed above, using consistent account navigation.
- Implement customer/vendor/admin login and customer/vendor registration from the exact designs. Admin registration is not public.
- Add server-enforced role and ownership protection if supported by the configured backend. Keep the vendor pending-approval flow.
- Verify registration/login validation and error states, redirects, access boundaries, sign-out, and session persistence when real auth is configured. If it is not configured, clearly separate mock UI behavior from production auth.

### Phase 3 — Seller hub

- Implement every designed seller dashboard, product, order, review, coupon, report, profile, and password page.
- Reuse one dashboard shell and consistent data/table/report patterns.
- Ensure all seller-facing records/actions are scoped to that seller and that product approval state is visible.
- Verify responsive dashboard navigation, list filters/actions, form validation, and all four data states.

### Phase 4 — Admin console

- Implement every designed admin dashboard, order, catalogue, vendor product approval, customer, vendor, and report page.
- Reuse one admin shell and shared tables, filters, status badges, reports, and confirmation patterns.
- Protect administrative actions, require confirmation for destructive actions, and require a denial reason where the design/PRD calls for it.
- Verify report filter consistency, pagination/export behavior where present, approval flows, and responsive layouts.

### Phase 5 — Whole-app verification

- Run the repository’s configured lint and production build. Run a TypeScript check using the existing project setup if a dedicated script is absent.
- Test the key customer, vendor, and admin navigation paths and the responsive breakpoints above.
- Check that all 52 HTML design references were reviewed and that all designed pages/components are represented in the route map or intentionally documented as an alternate/reference.
- Check seller attribution, multi-seller order structure, role/ownership boundaries, empty/loading/error states, accessibility, and token-only styling.
- Fix regressions before finishing. Report what is implemented, checks run and their results, and any blocked integrations or unresolved product decisions. Do not claim unverified features work.

## 7. Scope discipline

- Keep changes focused on implementing the Stoa marketplace represented by the supplied designs and PRD.
- Do not add OAuth, email verification, unrelated promotions, un-designed dashboard pages, or new business rules unless a design/PRD requires them or the owner approves them. Implement password reset only to the extent required by the login design and PRD, using a real configured backend rather than a fake success state.
- Do not replace the project stack or reorganize unrelated files.
- If a design conflicts with the PRD or repository, identify the conflict and follow the repository and PRD guidance; ask when it changes user-visible behavior or requires a product decision.
- Do not finish with a plan only. Implement, verify, and summarize the resulting work.
