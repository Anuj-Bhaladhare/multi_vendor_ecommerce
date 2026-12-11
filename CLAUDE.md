# CLAUDE.md — Stoa Marketplace

Guidance for Claude when working in this repository. Read this file and `docs/DESIGN_SYSTEM.md` (visual reference: `src/designs/Design System.dc.html`) before making changes.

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

1. **Inspect, don't assume.** Check `package.json`, `next.config.*`, `tsconfig.json`, `components.json` (shadcn), and the existing `app/` tree. Match what exists (App Router vs Pages, Tailwind v3 vs v4, `src/` dir or not, package manager lockfile).
2. If something below conflicts with the actual repo, **the repo wins** — then update this file.
3. Reuse an existing component before creating one. Search `components/` first.
4. Ask before adding dependencies, new top-level folders, or changing tokens.

## 3. Tech stack (target)

Confirm each item against `package.json`; items marked *(verify)* were not visible from the design.

- **Next.js 16.5** (App Router, `src/app/`, Turbopack, `cacheComponents` + `reactCompiler` on) + **React 19.3** + **TypeScript** (strict)
- **Tailwind CSS v4** — tokens from `src/designs/stoa-tokens.css` mapped in `src/app/globals.css` (`@theme inline`)
- No component library is installed: primitives are hand-built in `src/components/ui` (shadcn naming kept in spirit)
- **lucide-react** icons (the only icon set; the only added dependency)
- **Charts:** token-styled SVG components in `src/components/charts` (no Chart.js — decided with the owner)
- **next/font/google**: Bricolage Grotesque, Instrument Sans, JetBrains Mono
- Forms: native forms + `useActionState` + shared validators (`features/*/…-form.ts`) used on client and server. No zod/react-hook-form.
- Tables: in-repo `components/data/DataTable` (no tanstack)
- Payments: Stripe — not installed; `/checkout/payment` refuses to proceed until `STRIPE_SECRET_KEY` is configured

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
  components/  hooks/  api.ts  schema.ts  types.ts
lib/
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
- Money stored as integer cents; format only at the edge with `lib/format.ts`.
- Until the backend exists, mock data lives in `features/<domain>/mock.ts` behind the same `api.ts` functions the real implementation will use.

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
5. Run `typecheck`, `lint` and `build` (scripts as defined in `package.json`) before declaring done.
6. When a token, component API or convention changes, update `DESIGN_SYSTEM.md` / this file in the same change.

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

## 12. Repo specifics (as built)

- **Scripts:** `npm run typecheck` (`next typegen && tsc --noEmit`), `npm run lint`, `npm run build`. `src/designs/` is ignored by ESLint.
- **Next 16 rules:** request data (`params`, `searchParams`, `usePathname`, `useSearchParams`) must be read inside `<Suspense>`. Pages follow `export default function Page({ searchParams }: PageProps<"/route">) { return <Suspense fallback={…}><Inner searchParams={searchParams} /></Suspense> }`. `error.tsx` receives `{ error, retry }` (not `reset`). `page.tsx` files export only `default` and `metadata`; shared constants live in `features/`.
- **Route groups:** seller hub pages are in `app/vendor/(hub)/` (login/register sit outside it); admin pages in `app/admin/(console)/`. Each group's layout renders `DashboardShell` with its nav config from `lib/nav.ts`.
- **Server → client props:** never pass functions or component types (e.g. lucide icons) from a server component to a client component. Pass elements (`icon={<ListFilter />}`), string templates (`productHref="/admin/products/:id"`) or value kinds (`value: "money" | "count"`). `"use server"` files export only async functions (types are fine).
- **Preview mode (no auth backend yet):** `features/auth/session.ts` returns fixed preview viewers (customer, approved vendor, admin). Guards `requireCustomer` / `requireApprovedVendor` / `requireAdmin` are the single place to swap in real auth. Login/register/add-vendor/change-password validate input and then refuse honestly — they never fake success.
- **Mock data:** `features/<domain>/mock.ts` behind `api.ts`. Server actions mutate in memory and `revalidatePath`; changes reset on server restart. Reporting "today" is `REPORT_TODAY` (`features/reports/periods.ts`).
- **Product review:** new vendor products are `Pending` until an admin approves. An edit to a live product is stored as `pendingUpdate` (`requestKind: "update"`) — the live listing is unchanged until approval; denial discards it and records `denyReason`. (PRD Q5 is still open; this is the conservative choice.)
- **Uploads / email / payouts:** file storage, email and Stripe Connect are not configured; the related controls are disabled with an explanation.
- **DataTable:** columns config (`csv`, `sortValue`, `mobile`, `srOnlyHeader`), URL-backed `q`/`sort`/`page`, CSV export of the filtered rows, `toolbar` and `header` slots, cards below 640px via `@container/main`.
