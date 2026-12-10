# Stoa — Design System

> Source of truth: `stoa-tokens.css` + the 50+ `.dc.html` design files (Design System, storefront, user account, vendor hub, admin console).
> Every value below was extracted from those files. If code and this doc disagree, the tokens file wins.

**Brand idea.** A *stoa* was the covered colonnade where independent merchants traded. **Jade** is the brand — calm, premium, used sparingly for actions. **Saffron** is reserved for deals. Everything else is **warm stone**.

---

## 1. Principles

1. **Tokens only.** No raw hex/px colors, radii, shadows or durations in components. Use CSS variables (or the Tailwind classes mapped to them).
2. **Jade = action, not decoration.** Primary buttons, links, active nav, focus rings, selected states. Never large jade floods except the sidebar "Setup guide" card (`--brand-900`) and the logo tile.
3. **Saffron = money-off / urgency only.** Discount badges, deal countdowns, cart count, "claimed" progress, the logo dot. Never for generic emphasis.
4. **Every product shows its seller.** Product cards, rows, tables, search results, mobile cards — always a `store` icon + seller name.
5. **Borders are shadows.** Cards separate from the page with `--shadow-xs/sm`, not 1px borders. Internal dividers use `box-shadow: inset 0 -1px 0 var(--border)`.
6. **Pills for controls, rounded rects for containers.** Buttons, inputs (search), badges, tabs, chips → `--radius-full`. Cards → `--radius-lg`/`--radius-xl`. Form fields → `--radius-sm`.
7. **Every data view has four states:** Default, Loading (skeleton), Empty, Error (with retry).
8. **Numbers are tabular.** Any price, count, stat or table number uses `font-variant-numeric: tabular-nums`.

---

## 2. Color

All colors are `oklch()` (copy `stoa-tokens.css` verbatim into `app/globals.css`).

### 2.1 Brand — Jade (hue 172)
| Token | Value | Use |
|---|---|---|
| `--brand-50` | `oklch(0.97 0.018 172)` | `--primary-subtle`: soft button bg, active nav item bg, selected row |
| `--brand-100` | `oklch(0.94 0.035 172)` | Soft button hover, focus halo (`0 0 0 4px`) |
| `--brand-200` | `oklch(0.88 0.06 172)` | `::selection`, sidebar card icon, image hover tint |
| `--brand-300` | `oklch(0.80 0.085 172)` | Icons on dark (toast check, AI bot button) |
| `--brand-400` | `oklch(0.70 0.10 172)` | `--ring` |
| `--brand-500` | `oklch(0.60 0.105 172)` | Charts (secondary series) |
| `--brand-600` | `oklch(0.51 0.095 172)` | Charts (primary series) |
| `--brand-700` | `oklch(0.43 0.08 172)` | **`--primary`**, active rail item, logo tile |
| `--brand-800` | `oklch(0.35 0.065 172)` | **`--primary-hover`** |
| `--brand-900` | `oklch(0.27 0.05 172)` | Dark promo card (sidebar setup guide) |
| `--brand-950` | `oklch(0.20 0.035 172)` | — |

### 2.2 Accent — Saffron (deals only)
| Token | Value | Use |
|---|---|---|
| `--accent-50` | `oklch(0.98 0.02 80)` | "accent" tone badge bg |
| `--accent-100` | `oklch(0.95 0.05 80)` | Tinted tiles |
| `--accent-200` | `oklch(0.91 0.09 80)` | Discount badge bg (`−18%`) |
| `--accent-500` | `oklch(0.78 0.14 75)` | Logo dot, cart count, stars, progress fill |
| `--accent-700` | `oklch(0.55 0.12 60)` | "accent" tone badge text |
| `--accent-900` | `oklch(0.35 0.07 55)` | Text on accent-200/500 |

### 2.3 Neutral — Warm stone (hue 85)
`--neutral-0` (white) · `25` · `50` · `100` · `150` · `200` · `300` · `400` · `500` · `600` · `700` · `800` · `900` · `950`

Key uses: `950` sidebar rail, footer, utility bar · `900` text, ink buttons, avatars, tooltips, toasts · `400` inactive rail icons · `300` switch track off.

### 2.4 Status (50 / 500 / 700)
| Family | 50 (bg) | 500 (dot, icon, chart) | 700 (text) |
|---|---|---|---|
| success | `oklch(0.96 0.04 150)` | `oklch(0.62 0.15 150)` | `oklch(0.45 0.11 150)` |
| warning | `oklch(0.97 0.05 85)` | `oklch(0.76 0.15 70)` | `oklch(0.52 0.12 60)` |
| error | `oklch(0.96 0.03 25)` | `oklch(0.60 0.19 25)` | `oklch(0.47 0.16 25)` |
| info | `oklch(0.96 0.03 240)` | `oklch(0.60 0.14 240)` | `oklch(0.45 0.12 240)` |

Rule: tinted surface = `*-50` background + `*-700` text. Never `*-500` text on `*-50` (fails contrast).

### 2.5 Semantic tokens (use these first)
| Token | Maps to | Use |
|---|---|---|
| `--bg` | neutral-25 | Page background |
| `--surface` | neutral-0 | Cards, panels, dropdowns, inputs inside muted groups |
| `--surface-muted` | neutral-50 | Row hover, table header, form group bg, ghost hover |
| `--surface-sunken` | neutral-100 | Search inputs, secondary buttons, tab track, skeletons, icon wells |
| `--surface-glass` | white / 0.86 | Sticky headers (with `backdrop-filter: blur(18px)`) |
| `--scrim` | stone / 0.4 | Modal / drawer overlay |
| `--text` | neutral-900 | Body text |
| `--text-muted` | neutral-600 | Secondary text, descriptions |
| `--text-subtle` | neutral-500 | Placeholders, captions, table headers, footer |
| `--text-inverse` | neutral-0 | Text on dark |
| `--border` | neutral-150 | Dividers |
| `--border-strong` | neutral-200 | Input outline (inset ring), vertical separators |
| `--primary` / `--primary-hover` / `--primary-fg` / `--primary-subtle` | brand-700 / 800 / white / brand-50 | Actions |
| `--ring` | brand-400 | Focus |
| `--on-dark-6/10/20/70` | white @ 6/10/20/72% | Hover & text on dark rail/cards |
| `--ph-a` / `--ph-b` | neutral-100 / 50 | Image placeholder stripes |

### 2.6 Status → tone mapping (badges)
The `TONE` map used across all pages — implement once as a `Badge` variant:

| Tone | bg | text | Used for |
|---|---|---|---|
| `success` | success-50 | success-700 | Delivered, Completed, Active, Approved, In stock, Paid |
| `warning` | warning-50 | warning-700 | Pending, Low stock, Unapplied changes, Processing |
| `error` | error-50 | error-700 | Failed, Canceled, Rejected, Denied, Out of stock, Refunded |
| `info` | info-50 | info-700 | Confirmed, Out for delivery, Shipping info |
| `brand` | primary-subtle | primary | New, Packaging, featured |
| `accent` | accent-50 | accent-700 | Promotions, deals |
| `neutral` | surface-sunken | neutral-700 | Inactive, Draft, counts |

Status badges in tables have a 6px `currentColor` dot before the label.

### 2.7 Chart palette (Chart.js)
Charts read tokens at runtime via `getComputedStyle` and convert to rgba.
- Series order: `--brand-600`, `--info-500`, `--accent-500`, `--success-500`, `--warning-500`, `--error-500`, `--neutral-400`.
- Gridlines `--neutral-150` · ticks `--neutral-500` 12px · tooltip bg `--neutral-900`, padding 12, cornerRadius 10.
- No legend inside canvas (render an HTML legend), no x-grid, no axis borders, y `beginAtZero`, max 6 ticks, `$12.3k` axis format.
- Doughnut: `cutout: '74%'`, `borderWidth: 3`, border `--neutral-0`, `hoverOffset: 6`; empty data → single `--neutral-150` ring, tooltip off.
- Interaction `mode: 'index', intersect: false`. Font family = `--font-body`.

---

## 3. Typography

| Family | Token | Use |
|---|---|---|
| **Bricolage Grotesque** (opsz 12–96, 400–700) | `--font-display` | Headings, card titles, prices, stat numbers, logo |
| **Instrument Sans** (400–700) | `--font-body` | All UI and body text |
| **JetBrains Mono** (400, 500) | `--font-mono` | SKUs, order IDs, SL numbers, kbd hints (`⌘K`) |

Load with `next/font/google` and expose as the CSS variables above.

### Scale
| Role | Token | Size / line-height / tracking | Family · weight |
|---|---|---|---|
| Display | `--fs-display` | `clamp(40px,5vw,64px)` / 1.02 / −0.035em | display · 600 |
| H1 | `--fs-h1` | `clamp(30px,3.4vw,44px)` / 1.08 / −0.03em | display · 600 |
| H2 (page title in dashboards, section title) | `--fs-h2` | `clamp(22px,2.2vw,28px)` / 1.15 / −0.02em | display · 600 |
| H3 (sidebar panel title, names) | `--fs-h3` | 21px / 1.25 / −0.015em | display · 600 |
| H4 (card title) | `--fs-h4` | 17px / 1.3 | display · 600 |
| Price | `--fs-price` / `--fs-price-lg` | 19px / 34px, −0.01em, tabular | display · 600 |
| Body large | `--fs-body-lg` | 17px | body · 400 |
| Body | `--fs-body` | 15px / 1.5 | body · 400 |
| UI text | — | 14px (buttons, nav items, table cells, inputs) | body · 500–600 |
| Small | `--fs-small` | 13px / 1.45 | body · 400 |
| Caption / eyebrow | `--fs-caption` | 11.5px, uppercase, +0.08–0.1em | body · 600 |

Conventions:
- Dashboard page header = H2 title + one-line `--text-muted` description beneath (gap 6px).
- Table header cells = caption style, `--text-subtle`.
- Stat values = display font, 22–34px, 600, tabular.
- Form labels = 14px / 600, required marker `*` in `--error-500`.
- `text-wrap: pretty` on descriptions and empty-state copy.

---

## 4. Spacing, sizing, layout

### 4.1 Spacing (8px scale)
`--space-half` 4 · `--space-1` 8 · `--space-1-5` 12 · `--space-2` 16 · `--space-3` 24 · `--space-4` 32 · `--space-5` 40 · `--space-6` 48 · `--space-8` 64 · `--space-10` 80 · `--space-12` 96

Fluid: `--gutter: clamp(16px,4vw,40px)` · `--section-gap: clamp(56px,7vw,96px)` · `--container: 1360px`.

Common rhythm: page sections gap `--space-3`; card internal gap `--space-2`; label→field 8px; icon→text 8–10px.

### 4.2 Control heights
| Element | Height |
|---|---|
| Storefront search | 52px |
| Primary/secondary button | 44px (compact 36–40px) |
| Form input / select | 44–46px |
| Dashboard header search | 40px |
| Icon button | 40px (storefront 44px) |
| Sidebar nav item | 40px |
| Tabs item | 40px (track padding 4px) |
| Pagination button | 36px min-width |
| Badge | 24px (table status 26px) |
| Table header row | min 44px; rows padding 12px |
| Mobile minimum hit target | 44px |

### 4.3 Radius
`--radius-xs` 6 (thumbnails) · `--radius-sm` 10 (inputs, nav items, rail buttons) · `--radius-md` 14 (inner cards, mobile row cards, alerts, chips) · `--radius-lg` 20 (dashboard cards, dropdowns, dialogs) · `--radius-xl` 28 (storefront panels, mobile frame) · `--radius-full` (buttons, badges, pills, avatars, search).

### 4.4 Elevation
| Token | Use |
|---|---|
| `--shadow-xs` | Sticky header, storefront panels, small floating buttons |
| `--shadow-sm` | Dashboard cards, active tab, chips |
| `--shadow-md` | Card hover, chip hover |
| `--shadow-lg` | Search results dropdown |
| `--shadow-xl` | Dropdown menus, dialogs, drawers, toasts |

### 4.5 Motion
`--ease: cubic-bezier(.2,.7,.2,1)` · `--dur-fast: 150ms` (hover bg/color) · `--dur: 220ms` (transforms, shadows, drawers) · `--dur-slow: 600ms`.
Keyframes: `stoa-rise` (popovers/toasts/dialogs enter: fade + 8px up) · `stoa-pulse` (skeletons, 1.4s infinite).
Card hover lift: `translateY(-2px/-3px)` + `--shadow-md`. Pressed: `scale(0.92–0.95)`. Respect `prefers-reduced-motion`.

---

## 5. App shells

### 5.1 Storefront shell (Home, Category, Product, Stores, Cart, Checkout, User account)
1. **Utility bar** — `--neutral-950`, 38px, `--fs-small`, `--neutral-300` text; truck icon in `--accent-500`; right links (Sell on Stoa, Track an order, Help center, phone) only on wide.
2. **Sticky header** — glass, `--container` max width, `--gutter` padding. Logo `stoa.` (display, 30px, 700, −0.05em; dot in `--accent-500`). Search pill 52px with "All categories" select (wide only) and 44px jade circular search button. Right: wishlist icon (count badge `--neutral-900`), account button (wide), **ink cart button** with saffron count and running total.
3. **Category nav row** (wide only) — soft "All categories" button, text nav, "Become a seller" link right.
4. **Mega menu** sidebar (10 categories, 41px rows) + hero.
5. **Footer** — `--neutral-950`, logo 34px, multi-column links.
User account pages use a 2-column grid: sticky account nav card (`--radius-xl`) + content.

### 5.2 Dashboard shell (Vendor hub + Admin console — identical structure)
```
┌──────┬─────────────┬─────────────────────────────────────────┐
│ Rail │ Section     │ Header (64px, sticky, glass)            │
│ 72px │ panel 236px │─────────────────────────────────────────│
│ 950  │ surface     │ <main> padding 32px (mobile 16px)       │
│      │             │  H2 + description                       │
│      │             │  Tabs / Filters / Stat cards / Charts   │
│      │             │  Table card + pagination                │
│      │             │  Footer (small, subtle)                 │
└──────┴─────────────┴─────────────────────────────────────────┘
```
- **Rail** (72px, `--neutral-950`): logo tile 44px (`--brand-700`, "s." with saffron dot) → 44px icon buttons (active: `--brand-700` bg / white; idle: transparent / `--neutral-400`; hover `--on-dark-10`) → spacer → AI support bot button (`--on-dark-6`, icon `--brand-300`).
- **Section panel** (236px, `--surface`, right edge `inset -1px 0 0 var(--border)`): identity row (36px avatar + name + role) → divider → panel title (H3) → groups with caption headings → items (40px, 16px icon, active = `--primary-subtle` bg + `--primary` text + 600; optional count pill 22px) → spacer → **Setup guide** card (`--brand-900`, progress bar `--accent-500`).
- **Header**: sidebar toggle (panel-left-close/open; `menu` when overlay) · breadcrumb (`--fs-small`, chevron separators, last item 600) · spacer · ⌘K search (260px, wide only) · "View marketplace" pill (wide only) · notifications (error-500 count) · orders (neutral-900 count) · support · fullscreen · user menu (38px avatar with online dot, name + role, chevron rotates 180° when open).
- **User dropdown**: 240px, `--radius-lg`, `--shadow-xl`; header with name + masked email; items 40px; destructive "Logout" in `--error-700` with `--error-50` hover. Opens on hover (180ms close delay) and click; closes on outside click / Escape.

**Admin rail sections:** Home · Orders · Catalog · People (Customers, Vendors, Delivery, Team, Support) · Marketing · Reports (Finance, Operations, Tax) · Settings.
**Vendor rail sections:** Home · Products · Orders · Reviews · Marketing · Reports · Delivery · Settings.
Admin identity: shield icon, "Stoa Admin / Master admin". Vendor identity: store initials on `--primary-subtle`.

---

## 6. Responsiveness

Breakpoints are based on the **shell / main-content width** (measured with ResizeObserver in the prototypes). In code use container queries or the equivalent viewport breakpoints below.

| Condition | Behaviour |
|---|---|
| Shell < **1024px** | Sidebar becomes an off-canvas drawer (`translateX(-105%)` → 0, `--shadow-xl`, scrim click closes). Header toggle shows `menu` icon. |
| Shell ≥ 1024px | Sidebar sticky, full height; toggle collapses it entirely (308px freed). |
| Main ≥ **1000px** ("wide") | Header extras visible (⌘K search, View marketplace, support, fullscreen, user name). Filters in 3–4 columns. Stat chips 4 across. |
| 640–999px | Filters 2 columns, chips 2 across, tables scroll horizontally inside the card. |
| Main < **640px** ("mobile") | Content padding 16px (`--space-2`), card padding 16px (desktop 24px), **tables become stacked cards**, filters 1 column. |

Storefront: utility links, category select, account button and category nav row only on wide; hamburger appears when narrow; search moves to its own full-width row.

**Table → card conversion (mobile):** each row becomes a card (`--radius-md`, `inset 0 0 0 1px var(--border)`, padding 16px): title (600, ellipsis) + seller sub-line + status badge on the right, then a 2-column grid of label/value pairs (label 11.5px `--text-subtle`, value 13.5px 600 tabular).

Tables on tablet: a CSS grid with explicit `grid-template-columns` (e.g. `44px minmax(260px,2fr) minmax(130px,1fr) 200px 120px 140px`) inside an `overflow-x: auto` wrapper.

---

## 7. Components

Names map 1:1 to **shadcn/ui** (the design tags elements with `data-ui="…"`). Restyle shadcn primitives with these tokens; don't invent parallel components.

### Button
| Variant | bg | text | hover |
|---|---|---|---|
| `default` (primary) | `--primary` | `--primary-fg` | `--primary-hover` |
| `ink` | `--neutral-900` | `--text-inverse` | `--neutral-800` |
| `secondary` | `--surface-sunken` | `--text` | `--neutral-150` |
| `soft` | `--primary-subtle` | `--primary` | `--brand-100` |
| `ghost` | transparent | `--primary` or `--text-muted` | `--surface-muted` / `--surface-sunken` |
| `destructive-soft` | `--surface` | `--error-700` | `--neutral-50` (used in error alerts) |
All: `--radius-full`, height 44 (sm 36–38, icon 40×40), padding 0 20px, weight 600, 14px, icon 15–16px + gap 8px, no border. Disabled: opacity 0.4.

### Badge
24px, padding 0 9px, `--radius-full`, 12px/600. Tones from §2.6. Variants: `discount` (accent-200/accent-900), `verified seller` (sunken bg + jade badge-check icon), status-with-dot (26px, 6px dot).

### Input / Select / Textarea
- **Form field**: 46px, padding 0 14px, `--radius-sm`, bg `--surface`, no border; outline drawn as `box-shadow: inset 0 0 0 1px var(--border-strong)`. Focus: `inset 0 0 0 1.5px var(--primary), 0 0 0 4px var(--brand-100)`. Error: ring in `--error-500` + message row (13px `circle-alert` icon, 12.5px `--error-700`, `role="alert"`).
- **Search pill (InputGroup)**: 40–44px, `--surface-sunken`, `--radius-full`, leading search icon `--text-subtle`, trailing clear (×) button 32px when filled.
- **Select**: native `<select>` with `appearance:none`, 40px right padding, chevron-down overlay; or shadcn Select styled the same.
- **Textarea**: same as field, min-height 46px, character counter bottom-right.
- **Phone InputGroup**: country-code select + input in one field separated by `inset -1px 0 0 var(--border)`.
- Form sections are grouped in `--surface-muted` panels (`--radius-md`, padding 16px) inside a card.

### Card
Dashboard: `--surface`, `--radius-lg`, `--shadow-sm`, padding 24px (mobile 16px). Card header: optional 34–40px round icon well (`--primary-subtle`/`--primary`) + H4 title + optional count badge, actions right. Storefront panels: `--radius-xl`, `--shadow-xs`.

### Stat card / Filter chip
Clickable chip (radio): `--surface`, `--radius-md`, `--shadow-sm`, 10px colored dot + 14px/600 label left, display-font 22px value right (tinted 700). Selected: `inset 0 0 0 1.5px var(--primary), var(--shadow-sm)`. Hover `--shadow-md`.
Overview stat cards (dashboards): icon well + caption label + large display value + delta.

### Tabs
Pill track: `--surface-sunken`, padding 4px, gap 4px, `--radius-full`, `align-self: flex-start`, horizontally scrollable. Item 40px, padding 0 18px, 14px/600, 16px icon. Active: `--surface` bg, `--text`, `--shadow-sm`. Idle: transparent, `--text-muted`. Report tabs are real links between routes.

### Table (DataTable)
- Header: `--surface-muted`, inset top/bottom border lines, caption type.
- Rows: 12px vertical padding, `inset 0 -1px 0 var(--border)` divider, hover `--surface-muted`.
- Cells: 14px; primary cell 600 with seller sub-line (11px store icon + 12px `--text-muted`); numbers right-aligned tabular; IDs/SL in mono 12.5px `--text-subtle`; one line + ellipsis.
- Toolbar (in card header): title + count badge, search pill (220–320px), sort, filter, **Export** (CSV).
- Pagination: "Showing **1–10** of 395 products" left; prev / pages with `…` gaps / next right; active page `--primary` bg.

### Filter panel
Card titled "Filter data" with `sliders-horizontal` icon well. Draft vs applied state: changes show "· Unapplied changes" (12.5px `--warning-700`) until **Apply**; **Reset** clears both. Grid: wide `repeat(3,1fr) 200px`, tablet 2 cols, mobile 1 col.

### Dropdown menu / Command
See §5.2. Search suggestions (storefront): 40px thumbnail, name + "by {seller}", price right; "No results" empty state inside.

### AlertDialog
Fixed overlay with `--scrim`; dialog max 420px, padding 24px, `--radius-lg`, `--shadow-xl`, `stoa-rise`. 48px icon circle (error tone for destructive), H4 title, muted body, right-aligned Cancel (secondary) + confirm.

### Toast (Sonner)
Bottom-center, 24px from bottom, pill, `--neutral-900` bg, white 14px/500, 17px `circle-check` in `--brand-300`, `--shadow-xl`, auto-dismiss 2.6s.

### Alert (destructive)
`--error-50` bg, `--error-700` text, `--radius-md`, `triangle-alert` icon, bold title + small body, "Retry" button (white, `--error-700` text, `refresh-cw` icon).

### Avatar
Round; initials in display font 700 on `--neutral-900` (admin) or tone tints (sellers: brand-100 / accent-100 / neutral-150 / info-50). Online dot 10px `--success-500` with 2px surface ring.

### Progress
6px (sidebar) / 4px (deal), `--radius-full`, track `--on-dark-20` or `--surface-sunken`, fill `--accent-500`.

### Switch
Track on `--primary`, off `--neutral-300`; knob translate 18px.

### Skeleton
`--surface-sunken` blocks with `stoa-pulse 1.4s ease-in-out infinite`, matching final layout geometry (e.g. 72px filter bar, 520px table).

### Empty state
Centered column, padding 48px 16px: 48–56px round icon well (`--surface-sunken` or `--surface`, icon 20–25px `--text-muted`), H4 title (display 600), `--fs-small` muted body (max ~380px, `text-wrap: pretty`), optional soft button ("Clear search").

### Error state (inline)
52px `--error-50` circle with `cloud-off` in `--error-500`, "Couldn't load this report", soft "Try again" button.

### ProductCard
- **Grid**: padding 8px, `--radius-lg`, hover lift + `--shadow-md`. Image `aspect-ratio 4/5`, `--radius-md`; discount badge top-left; glass wishlist button 36px top-right; centered quick-view eye (52px glass) on hover with brand-200 multiply tint. Body: seller row (store icon, 12px muted) → name (14.5px/500, 2-line clamp, min-height 39px) → rating (saffron star, value, review count) → optional "claimed" progress → price (display `--fs-price`; strikethrough compare 12px subtle) + add-to-cart pill 36px.
- **Row** variant (cart, search, lists) and **Skeleton** variant.
- States: default, wishlisted (filled heart), flash deal (stock bar), no discount, loading.

### Sheet / Drawer
Mobile menu, cart drawer, dashboard sidebar overlay: `--surface`, `--shadow-xl`, slide 220ms `--ease`, scrim closes.

---

## 8. Iconography
**Lucide** (`lucide-react` in code; design used `lucide-static@0.468.0`). Sizes: 13–14px inline meta · 15–16px buttons/nav · 17–18px header actions · 20px rail/header icons · 22–25px empty states. Icons inherit `currentColor`. Never mix icon sets.

Recurring mappings: `store` seller · `package` product · `shopping-bag` orders · `warehouse` stock · `chart-column` reports · `users` people · `megaphone` marketing · `settings-2` settings · `bot` AI support · `badge-check` verified · `sliders-horizontal` filters · `triangle-alert` error · `cloud-off` load failure.

---

## 9. Imagery
No real photos in the design — product images are placeholders: `repeating-linear-gradient(135deg, var(--ph-a) 0 10px, var(--ph-b) 10px 20px)` with a mono lowercase caption. In code use `next/image` inside the same rounded, aspect-locked frame and keep the striped fallback while loading / on error.

---

## 10. Content & formatting
- Currency: `$1,234.56` (`en-US`, 2 decimals); axes `$12.3k`.
- Dates: `10 Dec 2026`; date-time `10 Dec 2026, 09:00 AM`.
- Counts: `toLocaleString('en-US')`.
- Emails masked in menus (`e****@stoa.market`).
- Tone: plain, specific, reassuring ("The inventory service timed out. Nothing changed — retry in a moment."). Sentence case everywhere except caption eyebrows.
- Footer (dashboards): "© 2026 Stoa Marketplace · Admin console · Payments by Stripe" + policy links.

---

## 11. Accessibility
- Text contrast ≥ 4.5:1 (tinted badges use 700 text on 50 bg).
- Visible focus: the input focus ring; buttons use `--ring`.
- Icon-only buttons need `aria-label`; tabs use `role="tablist"/"tab"` + `aria-selected`; chips use `role="radiogroup"/"radio"` + `aria-checked`; menus `aria-haspopup`/`aria-expanded`; loading regions `aria-busy`; errors `role="alert"`; toasts `role="status"`.
- Escape closes menus/dialogs; outside click closes popovers.
- Hit targets ≥ 44px on mobile.
