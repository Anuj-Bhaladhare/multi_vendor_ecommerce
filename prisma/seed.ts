/**
 * Seed (CLAUDE.md §12.7). Idempotent: every run converges to the same rows.
 *
 *   npm run db:seed                 base data + master admin
 *   SEED_DEMO=1 npm run db:seed     + demo sellers, products, customers, orders, …
 *
 * Env: SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD (min 8 chars) — required.
 *      SEED_DEMO_PASSWORD — optional; if set, demo users get this password, otherwise they can't sign in.
 *
 * Idempotency rules:
 * - Rows with a natural or seed key are upserted. Demo rows use deterministic UUIDs (sid()).
 * - Admin-editable values (platform settings, the admin's password) are only written on create,
 *   so re-seeding never overwrites changes made in the app.
 * - Append-only rows without a natural key (ledger_entries, sub_order_status_history,
 *   shipment_events) are inserted only in the run that creates their order.
 */
import "dotenv/config";

import { createHash } from "node:crypto";

import { hash } from "@node-rs/argon2";
import { PrismaPg } from "@prisma/adapter-pg";

import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import type {
  LedgerStatus,
  RoleScope,
  ShipmentStatus,
  SubOrderStatus,
} from "../src/generated/prisma/enums";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL must be set before running the seed script.");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
type Tx = Prisma.TransactionClient;
const D = (v: string | number | Prisma.Decimal) => new Prisma.Decimal(v);
const ZERO = D(0);
const r2 = (v: Prisma.Decimal) => v.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

/** Deterministic UUID (v5 layout) for seed rows, so re-runs hit the same primary keys. */
function sid(name: string): string {
  const h = createHash("sha1").update(`stoa-seed:${name}`).digest("hex");
  const variant = ((parseInt(h[16], 16) & 0x3) | 0x8).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${variant}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const DAY = 86_400_000;
const HOUR = 3_600_000;
const now = new Date();
const daysAgo = (n: number) => new Date(now.getTime() - n * DAY);
const dateOnly = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));

// argon2id, doc §14: m = 64 MB, t = 3, p = 1. (Algorithm.Argon2id = 2; const enums can't be imported here.)
const hashPassword = (password: string) =>
  hash(password, { algorithm: 2, memoryCost: 65_536, timeCost: 3, parallelism: 1 });

// ===========================================================================
// Base data
// ===========================================================================

const ROLES: { key: string; name: string; scope: RoleScope }[] = [
  { key: "customer", name: "Customer", scope: "platform" },
  { key: "vendor_owner", name: "Store owner", scope: "store" },
  { key: "vendor_staff", name: "Store staff", scope: "store" },
  { key: "admin", name: "Admin", scope: "platform" },
  { key: "master_admin", name: "Master admin", scope: "platform" },
];

/** module.action keys covering the doc §14 role table. */
const PERMISSIONS: Record<string, string> = {
  "profile.read": "View own profile",
  "profile.update": "Edit own profile (store profile for sellers)",
  "profile.change_password": "Change own password",
  "addresses.manage": "Manage own address book",
  "cart.manage": "Use cart and wishlist",
  "orders.place": "Check out and place orders",
  "orders.read_own": "View own orders and tracking",
  "orders.read": "View orders (store-scoped for sellers)",
  "orders.update_status": "Change sub-order status",
  "reviews.write": "Review delivered items",
  "reviews.reply": "Reply to reviews of own products",
  "reviews.toggle": "Show or hide reviews of own products",
  "reviews.moderate": "Moderate any review",
  "tickets.create": "Open and reply to own support tickets",
  "chat.use": "Message sellers and the assistant",
  "products.read": "View products in the console",
  "products.create": "Create products",
  "products.update": "Edit products",
  "products.delete": "Delete products",
  "products.approve": "Approve or deny vendor product requests",
  "coupons.read": "View coupons",
  "coupons.create": "Create coupons",
  "coupons.update": "Edit coupons",
  "coupons.delete": "Delete coupons",
  "reports.read": "View reports",
  "payouts.withdraw": "Request payouts",
  "customers.read": "View customers",
  "customers.block": "Block or unblock customers",
  "customers.delete": "Delete customer accounts",
  "vendors.read": "View vendors",
  "vendors.create": "Create and approve vendors",
  "roles.manage": "Manage roles and team members",
  "settings.manage": "Manage platform settings",
};

const PRODUCT_PERMS = ["products.read", "products.create", "products.update", "products.delete"];
const COUPON_PERMS = ["coupons.read", "coupons.create", "coupons.update", "coupons.delete"];
const ROLE_PERMISSIONS: Record<string, string[]> = {
  customer: [
    "profile.read", "profile.update", "profile.change_password", "addresses.manage", "cart.manage",
    "orders.place", "orders.read_own", "reviews.write", "tickets.create", "chat.use",
  ],
  vendor_owner: [
    ...PRODUCT_PERMS, "orders.read", "orders.update_status", ...COUPON_PERMS, "reviews.reply", "reviews.toggle",
    "reports.read", "payouts.withdraw", "profile.read", "profile.update", "profile.change_password",
  ],
  // [A] doc §14: subset of vendor_owner without payouts and the owner's password.
  vendor_staff: [
    ...PRODUCT_PERMS, "orders.read", "orders.update_status", ...COUPON_PERMS, "reviews.reply", "reviews.toggle",
    "reports.read", "profile.read",
  ],
  admin: [
    "orders.read", "products.approve", ...PRODUCT_PERMS, "customers.read", "customers.block", "vendors.read",
    "vendors.create", "reviews.moderate", "reports.read",
  ],
  master_admin: Object.keys(PERMISSIONS),
};

const COUNTRIES = [
  { iso2: "US", name: "United States", dialCode: "+1" },
  { iso2: "CA", name: "Canada", dialCode: "+1" },
  { iso2: "GB", name: "United Kingdom", dialCode: "+44" },
  { iso2: "AU", name: "Australia", dialCode: "+61" },
  { iso2: "DE", name: "Germany", dialCode: "+49" },
  { iso2: "FR", name: "France", dialCode: "+33" },
  { iso2: "JP", name: "Japan", dialCode: "+81" },
];

const CARRIERS = [
  { name: "UPS", trackingUrlTemplate: "https://www.ups.com/track?tracknum={tracking}" },
  { name: "USPS", trackingUrlTemplate: "https://tools.usps.com/go/TrackConfirmAction?tLabels={tracking}" },
  { name: "FedEx", trackingUrlTemplate: "https://www.fedex.com/fedextrack/?trknbr={tracking}" },
  { name: "DHL", trackingUrlTemplate: "https://www.dhl.com/us-en/home/tracking/tracking-express.html?tracking-id={tracking}" },
];

const SETTINGS: { key: string; value: number; description: string }[] = [
  { key: "commission_rate_default", value: 10, description: "Commission % when a store has no own rate" },
  { key: "free_delivery_threshold", value: 50, description: "Per-seller subtotal (USD) for free Stoa Standard delivery" },
  { key: "cod_max_amount", value: 1000, description: "Maximum order total (USD) for cash on delivery" },
  { key: "payout_delay_days", value: 7, description: "Days after delivery before seller funds become available" },
  { key: "return_window_days", value: 30, description: "Days after delivery a return can be requested" },
  { key: "low_stock_threshold", value: 20, description: "Default low-stock threshold for new products" },
  { key: "ai_generations_per_month", value: 50, description: "AI listing/reply generations per store per month" },
];

const CATEGORIES = [
  { slug: "mens-fashion", name: "Men's Fashion" },
  { slug: "womens-fashion", name: "Women's Fashion" },
  { slug: "electronics", name: "Electronics" },
  { slug: "home-kitchen", name: "Home & Kitchen" },
  { slug: "kitchen-dining", name: "Kitchen & dining" },
  { slug: "kids-baby", name: "Kids & baby" },
  { slug: "beauty", name: "Beauty" },
  { slug: "printables-templates", name: "Printables & templates" },
];

const SHIPPING_METHOD_ID = sid("shipping_method:stoa_standard");
const STANDARD_FEE = D("4.99");
const TAX_RATE = D(8);
const COMMISSION_RATE = D(10);
const FREE_DELIVERY_THRESHOLD = D(50);
const PAYOUT_DELAY_DAYS = 7;

async function seedBase(): Promise<{ adminId: string; roleIds: Map<string, number> }> {
  // Roles & permissions
  for (const r of ROLES) {
    await prisma.role.upsert({ where: { key: r.key }, create: r, update: { name: r.name, scope: r.scope } });
  }
  for (const [key, description] of Object.entries(PERMISSIONS)) {
    const moduleName = key.split(".")[0];
    await prisma.permission.upsert({ where: { key }, create: { key, module: moduleName, description }, update: { module: moduleName, description } });
  }
  const roleIds = new Map((await prisma.role.findMany({ select: { id: true, key: true } })).map((r) => [r.key, r.id]));
  const permIds = new Map((await prisma.permission.findMany({ select: { id: true, key: true } })).map((p) => [p.key, p.id]));
  for (const [roleKey, keys] of Object.entries(ROLE_PERMISSIONS)) {
    const roleId = roleIds.get(roleKey)!;
    const wanted = keys.map((k) => {
      const id = permIds.get(k);
      if (id === undefined) throw new Error(`Unknown permission ${k} for ${roleKey}`);
      return id;
    });
    // Sync: the seeded matrix is the source of truth for the built-in roles.
    await prisma.rolePermission.deleteMany({ where: { roleId, permissionId: { notIn: wanted } } });
    await prisma.rolePermission.createMany({
      data: wanted.map((permissionId) => ({ roleId, permissionId })),
      skipDuplicates: true,
    });
  }

  // Reference data
  for (const c of COUNTRIES) {
    await prisma.country.upsert({
      where: { iso2: c.iso2 },
      create: { ...c, isShippingEnabled: true },
      update: { name: c.name, dialCode: c.dialCode },
    });
  }
  const standard = { name: "Stoa Standard", minDays: 3, maxDays: 5, baseFee: STANDARD_FEE, isActive: true };
  await prisma.shippingMethod.upsert({
    where: { code: "stoa_standard" },
    create: { id: SHIPPING_METHOD_ID, code: "stoa_standard", ...standard },
    update: standard,
  });
  for (const c of CARRIERS) {
    await prisma.carrier.upsert({ where: { id: sid(`carrier:${c.name}`) }, create: { id: sid(`carrier:${c.name}`), ...c }, update: c });
  }
  await prisma.taxRate.upsert({
    where: { id: sid("tax_rate:US") },
    create: { id: sid("tax_rate:US"), countryIso2: "US", regionCode: null, ratePercent: TAX_RATE, isActive: true },
    update: {},
  });
  for (const s of SETTINGS) {
    await prisma.platformSetting.upsert({
      where: { key: s.key },
      create: s,
      update: { description: s.description }, // value is admin-editable: never overwritten
    });
  }

  // Master admin
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to seed the master admin.");
  if (password.length < 8) throw new Error("SEED_ADMIN_PASSWORD must be at least 8 characters.");
  const existingAdmin = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  const admin = existingAdmin ?? (await prisma.user.create({
    data: {
      email,
      passwordHash: await hashPassword(password),
      firstName: "Stoa",
      lastName: "Admin",
      displayName: "Stoa Admin",
      emailVerifiedAt: now,
      passwordChangedAt: now,
    },
    select: { id: true },
  }));
  await prisma.userRole.createMany({
    data: [{ id: sid(`user_role:${admin.id}:master_admin`), userId: admin.id, roleId: roleIds.get("master_admin")! }],
    skipDuplicates: true,
  });

  // Categories (top level)
  for (const [i, c] of CATEGORIES.entries()) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      create: { id: sid(`category:${c.slug}`), level: 1, name: c.name, slug: c.slug, path: `/${c.slug}`, sortOrder: i },
      update: { name: c.name, sortOrder: i },
    });
  }

  // In-house store
  const essentials = {
    name: "Stoa Essentials",
    tagline: "Everyday basics, sold and shipped by Stoa",
    addressLine: "Stoa fulfilment centre",
    city: "New York",
    region: "NY",
    countryIso2: "US",
    isInHouse: true,
    status: "active" as const,
    isVerified: true,
    commissionRate: ZERO, // the platform takes no commission from its own store
  };
  await prisma.store.upsert({
    where: { slug: "stoa-essentials" },
    create: { id: sid("store:stoa-essentials"), slug: "stoa-essentials", ownerUserId: admin.id, approvedBy: admin.id, approvedAt: now, ...essentials },
    update: essentials,
  });

  return { adminId: admin.id, roleIds };
}

// ===========================================================================
// Demo data (SEED_DEMO=1)
// ===========================================================================

interface PersonSpec { key: string; email: string; firstName: string; lastName: string; phone: string }

const OWNERS: Record<string, PersonSpec> = {
  "marlow-and-finch": { key: "owner:mf", email: "james.dawson@example.com", firstName: "James", lastName: "Dawson", phone: "5550101" },
  "atelier-nomad": { key: "owner:an", email: "lina.haddad@example.com", firstName: "Lina", lastName: "Haddad", phone: "5550102" },
  "pixel-harbor": { key: "owner:ph", email: "owen.park@example.com", firstName: "Owen", lastName: "Park", phone: "5550103" },
};

const STORES = [
  { slug: "marlow-and-finch", name: "Marlow & Finch", tagline: "Leather goods, handmade in small batches", city: "Portland", region: "OR", postalCode: "97205", addressLine: "820 SW Morrison St", category: "womens-fashion" },
  { slug: "atelier-nomad", name: "Atelier Nomad", tagline: "Fine jewelry and leather essentials", city: "Austin", region: "TX", postalCode: "78701", addressLine: "301 Congress Ave", category: "womens-fashion" },
  { slug: "pixel-harbor", name: "Pixel Harbor", tagline: "Phones, laptops and consoles", city: "Seattle", region: "WA", postalCode: "98101", addressLine: "1201 3rd Ave", category: "electronics" },
] as const;
type StoreSlug = (typeof STORES)[number]["slug"];

interface VariantSpec { key: string; label: string; options: Record<string, string>; price: string; stock: number }
interface ProductSpec {
  key: string; store: StoreSlug; name: string; category: string; price: string; stock: number;
  discount?: { type: "flat" | "percent"; value: string }; featured?: boolean; variants?: VariantSpec[]; description: string;
}

const PRODUCTS: ProductSpec[] = [
  { key: "heritage-leather-tote", store: "marlow-and-finch", name: "Heritage Leather Tote", category: "womens-fashion", price: "185.00", stock: 0, featured: true,
    description: "<p>Full-grain leather tote with a suede-lined interior and brass hardware.</p>",
    variants: [
      { key: "tan", label: "Tan", options: { Color: "Tan" }, price: "185.00", stock: 14 },
      { key: "black", label: "Black", options: { Color: "Black" }, price: "185.00", stock: 9 },
    ] },
  { key: "waxed-canvas-weekender", store: "marlow-and-finch", name: "Waxed Canvas Weekender", category: "mens-fashion", price: "149.00", stock: 32,
    discount: { type: "percent", value: "10" }, description: "<p>Water-resistant waxed canvas with leather handles. Fits carry-on limits.</p>" },
  { key: "stoneware-pour-over-set", store: "marlow-and-finch", name: "Stoneware Pour-Over Set", category: "kitchen-dining", price: "64.00", stock: 18,
    description: "<p>Hand-thrown dripper and carafe in speckled glaze.</p>" },
  { key: "crystal-tennis-bracelet", store: "atelier-nomad", name: "Crystal Tennis Bracelet", category: "womens-fashion", price: "160.00", stock: 25,
    discount: { type: "flat", value: "40" }, description: "<p>Sterling silver bracelet set with hand-placed crystals.</p>" },
  { key: "gold-vermeil-hoop-earrings", store: "atelier-nomad", name: "Gold Vermeil Hoop Earrings", category: "womens-fashion", price: "48.00", stock: 60, featured: true,
    description: "<p>18k gold vermeil over sterling silver. Hypoallergenic.</p>" },
  { key: "leather-chelsea-boots", store: "atelier-nomad", name: "Leather Chelsea Boots", category: "mens-fashion", price: "210.00", stock: 0,
    description: "<p>Goodyear-welted Chelsea boots in oiled leather.</p>",
    variants: [
      { key: "us-8", label: "US 8", options: { Size: "US 8" }, price: "210.00", stock: 4 },
      { key: "us-9", label: "US 9", options: { Size: "US 9" }, price: "210.00", stock: 7 },
      { key: "us-10", label: "US 10", options: { Size: "US 10" }, price: "210.00", stock: 5 },
    ] },
  { key: "magsafe-leather-wallet", store: "atelier-nomad", name: "MagSafe Leather Wallet", category: "mens-fashion", price: "59.00", stock: 0,
    description: "<p>Slim leather card wallet that snaps onto MagSafe phones.</p>" },
  { key: "iphone-15-pro-256", store: "pixel-harbor", name: "iPhone 15 Pro, 256 GB", category: "electronics", price: "1099.00", stock: 0, featured: true,
    description: "<p>Titanium design, A17 Pro chip, 48 MP main camera. Unlocked.</p>",
    variants: [
      { key: "natural", label: "Natural Titanium", options: { Color: "Natural Titanium" }, price: "1099.00", stock: 12 },
      { key: "black", label: "Black Titanium", options: { Color: "Black Titanium" }, price: "1099.00", stock: 8 },
    ] },
  { key: "kindle-paperwhite-16", store: "pixel-harbor", name: "Kindle Paperwhite, 16 GB", category: "electronics", price: "149.00", stock: 40,
    description: "<p>6.8″ glare-free display, adjustable warm light, weeks of battery.</p>" },
  { key: "nintendo-switch-oled", store: "pixel-harbor", name: "Nintendo Switch OLED", category: "electronics", price: "349.00", stock: 6,
    description: "<p>7″ OLED screen, wide adjustable stand, 64 GB storage.</p>" },
];

const CUSTOMERS: (PersonSpec & { address: { label: string; line1: string; city: string; region: string; postalCode: string } })[] = [
  { key: "customer:maya", email: "maya.chen@example.com", firstName: "Maya", lastName: "Chen", phone: "5550142",
    address: { label: "Home", line1: "214 Atlantic Ave, Apt 3", city: "Brooklyn", region: "NY", postalCode: "11201" } },
  { key: "customer:priya", email: "priya.nair@example.com", firstName: "Priya", lastName: "Nair", phone: "5550178",
    address: { label: "Home", line1: "48 Linden St", city: "Cambridge", region: "MA", postalCode: "02138" } },
];

interface LineSpec { product: string; variant?: string; qty: number }
interface PartSpec {
  store: StoreSlug; lines: LineSpec[]; status: SubOrderStatus; coupon?: string;
  carrier?: string; tracking?: string; shippedDaysAgo?: number; deliveredDaysAgo?: number;
}
interface OrderSpec { key: string; customer: string; placedDaysAgo: number; method: "card" | "cod"; deliveryCode: string; parts: PartSpec[] }

const ORDERS: OrderSpec[] = [
  { key: "order:1", customer: "customer:maya", placedDaysAgo: 20, method: "card", deliveryCode: "4821", parts: [
    { store: "marlow-and-finch", lines: [{ product: "heritage-leather-tote", variant: "tan", qty: 1 }], status: "delivered",
      carrier: "UPS", tracking: "1ZSEED0000000001", shippedDaysAgo: 17, deliveredDaysAgo: 13 },
    { store: "atelier-nomad", lines: [{ product: "gold-vermeil-hoop-earrings", qty: 1 }], status: "delivered",
      carrier: "USPS", tracking: "9400SEED00000002", shippedDaysAgo: 18, deliveredDaysAgo: 14 },
  ] },
  { key: "order:2", customer: "customer:priya", placedDaysAgo: 3, method: "card", deliveryCode: "7305", parts: [
    { store: "pixel-harbor", lines: [{ product: "kindle-paperwhite-16", qty: 1 }], status: "shipped", coupon: "coupon:pixel10",
      carrier: "FedEx", tracking: "7712SEED00000003", shippedDaysAgo: 1 },
    { store: "marlow-and-finch", lines: [{ product: "waxed-canvas-weekender", qty: 1 }], status: "processing" },
  ] },
  { key: "order:3", customer: "customer:maya", placedDaysAgo: 10, method: "cod", deliveryCode: "1958", parts: [
    { store: "atelier-nomad", lines: [{ product: "crystal-tennis-bracelet", qty: 1 }], status: "delivered",
      carrier: "UPS", tracking: "1ZSEED0000000004", shippedDaysAgo: 8, deliveredDaysAgo: 6 },
  ] },
];

const COUPON = {
  key: "coupon:pixel10", store: "pixel-harbor" as StoreSlug, code: "PIXEL10", title: "10% off electronics",
  percent: D(10), maxDiscount: D(50), minPurchase: D(100),
};

const REVIEWS = [
  { key: "review:1", order: "order:1", part: 0, line: 0, rating: 5,
    comment: "Beautiful leather and the stitching is perfect. Worth every penny.",
    reply: "Thank you, Maya! Enjoy the tote — it only gets better with age." },
  { key: "review:2", order: "order:3", part: 0, line: 0, rating: 4,
    comment: "Sparkles beautifully. The clasp is a little stiff at first." },
];

const STATUS_FLOW: SubOrderStatus[] = ["pending", "confirmed", "processing", "shipped", "out_for_delivery", "delivered"];

/** File row for a placeholder image: no object in storage yet, the UI shows the striped placeholder. */
function placeholderFile(key: string, purpose: "product_thumbnail" | "product_image", storeId: string, uploadedBy: string) {
  const storageKey = `seed/${key}.jpg`;
  return {
    id: sid(`file:${key}`),
    uploadedBy,
    storeId,
    purpose,
    storageKey,
    originalName: `${key.split("/").pop()}.jpg`,
    mimeType: "image/jpeg",
    sizeBytes: BigInt(1),
    width: 1200,
    height: 1200,
    checksumSha256: createHash("sha256").update(storageKey).digest("hex"),
    visibility: "public" as const,
    scanStatus: "clean" as const,
  };
}

async function upsertUser(p: PersonSpec, passwordHash: string | null): Promise<string> {
  const id = sid(`user:${p.key}`);
  const data = {
    firstName: p.firstName, lastName: p.lastName, displayName: `${p.firstName} ${p.lastName}`,
    phoneCountryCode: "+1", phone: p.phone,
  };
  const existing = await prisma.user.findUnique({ where: { email: p.email }, select: { id: true } });
  if (existing) {
    await prisma.user.update({ where: { id: existing.id }, data });
    return existing.id;
  }
  await prisma.user.create({ data: { id, email: p.email, passwordHash, emailVerifiedAt: now, ...data } });
  return id;
}

async function seedDemo(adminId: string, roleIds: Map<string, number>) {
  const demoPassword = process.env.SEED_DEMO_PASSWORD;
  const demoHash = demoPassword ? await hashPassword(demoPassword) : null;

  // Sellers
  const storeIds = new Map<StoreSlug, string>();
  const ownerIds = new Map<StoreSlug, string>();
  for (const s of STORES) {
    const ownerId = await upsertUser(OWNERS[s.slug], demoHash);
    const fields = {
      name: s.name, tagline: s.tagline, addressLine: s.addressLine, city: s.city, region: s.region, postalCode: s.postalCode,
      countryIso2: "US", primaryCategoryId: sid(`category:${s.category}`), contactEmail: OWNERS[s.slug].email,
      status: "active" as const, isVerified: true,
    };
    const store = await prisma.store.upsert({
      where: { slug: s.slug },
      create: { id: sid(`store:${s.slug}`), slug: s.slug, ownerUserId: ownerId, approvedBy: adminId, approvedAt: daysAgo(90), termsAcceptedAt: daysAgo(91), ...fields },
      update: fields,
      select: { id: true },
    });
    storeIds.set(s.slug, store.id);
    ownerIds.set(s.slug, ownerId);
    await prisma.userRole.createMany({
      data: [{ id: sid(`user_role:${ownerId}:vendor_owner:${store.id}`), userId: ownerId, roleId: roleIds.get("vendor_owner")!, storeId: store.id }],
      skipDuplicates: true,
    });
  }

  // Products, variants, placeholder images
  const productIds = new Map<string, string>();
  const variantIds = new Map<string, string>();
  for (const p of PRODUCTS) {
    const storeId = storeIds.get(p.store)!;
    const ownerId = ownerIds.get(p.store)!;
    const thumb = placeholderFile(`products/${p.key}/thumb`, "product_thumbnail", storeId, ownerId);
    const images = [1, 2].map((n) => placeholderFile(`products/${p.key}/image-${n}`, "product_image", storeId, ownerId));
    for (const f of [thumb, ...images]) {
      await prisma.file.upsert({ where: { id: f.id }, create: f, update: {} });
    }
    const productId = sid(`product:${p.key}`);
    const stock = p.variants ? p.variants.reduce((n, v) => n + v.stock, 0) : p.stock;
    const sku = p.key.toUpperCase().slice(0, 24);
    const fields = {
      name: p.name, description: p.description, categoryId: sid(`category:${p.category}`),
      unitPrice: D(p.price), discountType: p.discount?.type ?? null, discountValue: D(p.discount?.value ?? 0),
      stockQty: stock, shippingCost: ZERO, thumbnailFileId: thumb.id, isFeatured: p.featured ?? false,
      approvalStatus: "approved" as const, isActive: true,
    };
    await prisma.product.upsert({
      where: { id: productId },
      create: { id: productId, storeId, productType: "physical", slug: p.key, sku, publishedAt: daysAgo(60), createdBy: ownerId, ...fields },
      update: fields,
    });
    productIds.set(p.key, productId);
    for (const [i, f] of images.entries()) {
      const id = sid(`product_image:${p.key}:${i}`);
      await prisma.productImage.upsert({ where: { id }, create: { id, productId, fileId: f.id, sortOrder: i, altText: p.name }, update: {} });
    }
    for (const v of p.variants ?? []) {
      const id = sid(`variant:${p.key}:${v.key}`);
      const vf = { label: v.label, options: v.options, price: D(v.price), stockQty: v.stock };
      await prisma.productVariant.upsert({
        where: { id },
        create: { id, productId, sku: `${sku}-${v.key.toUpperCase()}`, ...vf },
        update: vf,
      });
      variantIds.set(`${p.key}:${v.key}`, id);
    }
  }

  // Customers with a default address
  const customers = new Map<string, { id: string; email: string; phone: string; addressId: string; spec: (typeof CUSTOMERS)[number] }>();
  for (const c of CUSTOMERS) {
    const userId = await upsertUser(c, demoHash);
    await prisma.userRole.createMany({
      data: [{ id: sid(`user_role:${userId}:customer`), userId, roleId: roleIds.get("customer")! }],
      skipDuplicates: true,
    });
    const addressId = sid(`address:${c.key}`);
    const address = {
      label: c.address.label, contactName: `${c.firstName} ${c.lastName}`, phoneCountryCode: "+1", phone: c.phone,
      line1: c.address.line1, city: c.address.city, region: c.address.region, postalCode: c.address.postalCode, countryIso2: "US",
    };
    await prisma.address.upsert({
      where: { id: addressId },
      create: { id: addressId, userId, isDefault: true, ...address },
      update: address,
    });
    customers.set(c.key, { id: userId, email: c.email, phone: c.phone, addressId, spec: c });
  }

  // Coupon
  const couponId = sid(COUPON.key);
  const pixelOwner = ownerIds.get(COUPON.store)!;
  await prisma.coupon.upsert({
    where: { id: couponId },
    create: {
      id: couponId, storeId: storeIds.get(COUPON.store)!, couponType: "discount_on_purchase", title: COUPON.title, code: COUPON.code,
      discountType: "percentage", discountValue: COUPON.percent, maxDiscount: COUPON.maxDiscount, minPurchase: COUPON.minPurchase,
      startsOn: dateOnly(daysAgo(30)), expiresOn: dateOnly(daysAgo(-60)), createdBy: pixelOwner,
    },
    update: {},
  });

  // Orders
  const carrierIds = new Map(CARRIERS.map((c) => [c.name, sid(`carrier:${c.name}`)]));
  for (const o of ORDERS) {
    await seedOrder(o, { customers, storeIds, ownerIds, productIds, variantIds, carrierIds, couponId });
  }

  // Reviews (+ seller reply)
  for (const r of REVIEWS) {
    const order = ORDERS.find((o) => o.key === r.order)!;
    const part = order.parts[r.part];
    const orderItemId = sid(`order_item:${order.key}:${r.part}:${r.line}`);
    const reviewId = sid(r.key);
    const at = new Date(daysAgo(part.deliveredDaysAgo!).getTime() + DAY);
    await prisma.productReview.upsert({
      where: { orderItemId },
      create: {
        id: reviewId, orderItemId, productId: productIds.get(part.lines[r.line].product)!, storeId: storeIds.get(part.store)!,
        customerId: customers.get(order.customer)!.id, rating: r.rating, comment: r.comment, createdAt: at,
      },
      update: {},
    });
    if (r.reply) {
      const replyId = sid(`${r.key}:reply`);
      await prisma.reviewReply.upsert({
        where: { id: replyId },
        create: { id: replyId, reviewId, authorUserId: ownerIds.get(part.store)!, authorType: "seller", body: r.reply, isAiDrafted: false, createdAt: new Date(at.getTime() + 3 * HOUR) },
        update: {},
      });
    }
  }

  // Support ticket
  const maya = customers.get("customer:maya")!;
  const ticketId = sid("ticket:1");
  const ticketAt = daysAgo(2);
  await prisma.supportTicket.upsert({
    where: { id: ticketId },
    create: {
      id: ticketId, userId: maya.id, subject: "Hoop earrings arrived without a box", type: "order_delivery", priority: "medium",
      orderId: sid("order:1"), storeId: storeIds.get("atelier-nomad")!,
      description: "My Gold Vermeil Hoop Earrings came loose in the mailer with no gift box. They look fine, but this was a gift.",
      firstResponseDueAt: new Date(ticketAt.getTime() + DAY), createdAt: ticketAt,
    },
    update: {},
  });
  const ticketMessageId = sid("ticket:1:message:1");
  await prisma.ticketMessage.upsert({
    where: { id: ticketMessageId },
    create: { id: ticketMessageId, ticketId, authorUserId: maya.id, authorType: "customer", body: "Could you send a gift box separately?", createdAt: ticketAt },
    update: {},
  });

  // Conversation with a seller
  const conversationId = sid("conversation:1");
  const convAt = daysAgo(16);
  const messages = [
    { key: "1", senderType: "customer" as const, senderUserId: maya.id, body: "Hi! Does the tan tote darken over time?", at: convAt },
    { key: "2", senderType: "seller" as const, senderUserId: ownerIds.get("marlow-and-finch")!, body: "It does — it develops a warm patina within a few months of daily use.", at: new Date(convAt.getTime() + 2 * HOUR) },
  ];
  await prisma.conversation.upsert({
    where: { id: conversationId },
    create: {
      id: conversationId, customerId: maya.id, channel: "seller", storeId: storeIds.get("marlow-and-finch")!,
      orderId: sid("order:1"), subOrderId: sid("sub_order:order:1:0"), subject: "Heritage Leather Tote",
      status: "open", isReadOnly: false, lastMessageAt: messages[1].at, customerUnreadCount: 1, createdAt: convAt,
    },
    update: {},
  });
  for (const m of messages) {
    const id = sid(`conversation:1:message:${m.key}`);
    await prisma.message.upsert({
      where: { id },
      create: { id, conversationId, senderType: m.senderType, senderUserId: m.senderUserId, body: m.body, createdAt: m.at, readAt: m.key === "1" ? m.at : null },
      update: {},
    });
  }

  await recomputeCounters();
}

interface OrderContext {
  customers: Map<string, { id: string; email: string; phone: string; addressId: string; spec: (typeof CUSTOMERS)[number] }>;
  storeIds: Map<StoreSlug, string>;
  ownerIds: Map<StoreSlug, string>;
  productIds: Map<string, string>;
  variantIds: Map<string, string>;
  carrierIds: Map<string, string>;
  couponId: string;
}

/** Checkout maths (one place, so order rows satisfy the CHECKs and the deferred grand-total trigger). */
function priceLine(l: LineSpec) {
  const p = PRODUCTS.find((x) => x.key === l.product)!;
  const v = l.variant ? p.variants!.find((x) => x.key === l.variant)! : undefined;
  const unit = D(v?.price ?? p.price);
  const perUnitDiscount = !p.discount ? ZERO : p.discount.type === "flat" ? D(p.discount.value) : r2(unit.mul(p.discount.value).div(100));
  const qty = l.qty;
  return {
    product: p, variant: v, qty, unit,
    discount: perUnitDiscount.mul(qty),
    lineTotal: unit.minus(perUnitDiscount).mul(qty),
  };
}

function pricePart(part: PartSpec) {
  const lines = part.lines.map(priceLine);
  const subtotal = lines.reduce((s, l) => s.plus(l.unit.mul(l.qty)), ZERO);
  const productDiscount = lines.reduce((s, l) => s.plus(l.discount), ZERO);
  const afterProduct = subtotal.minus(productDiscount);
  let couponDiscount = ZERO;
  if (part.coupon) {
    if (afterProduct.lessThan(COUPON.minPurchase)) throw new Error(`${part.coupon}: below minimum purchase`);
    couponDiscount = Prisma.Decimal.min(r2(afterProduct.mul(COUPON.percent).div(100)), COUPON.maxDiscount);
  }
  const net = afterProduct.minus(couponDiscount);
  const shippingFee = net.greaterThanOrEqualTo(FREE_DELIVERY_THRESHOLD) ? ZERO : STANDARD_FEE;
  const taxAmount = r2(net.mul(TAX_RATE).div(100));
  const total = net.plus(shippingFee).plus(taxAmount);
  const commissionAmount = r2(net.mul(COMMISSION_RATE).div(100));
  return { lines, subtotal, productDiscount, couponDiscount, net, shippingFee, taxAmount, total, commissionAmount, sellerNetAmount: total.minus(commissionAmount) };
}

async function seedOrder(o: OrderSpec, ctx: OrderContext) {
  const orderId = sid(o.key);
  const customer = ctx.customers.get(o.customer)!;
  const placedAt = daysAgo(o.placedDaysAgo);
  const parts = o.parts.map((p, i) => ({ spec: p, index: i, id: sid(`sub_order:${o.key}:${i}`), money: pricePart(p) }));
  const sum = (f: (m: ReturnType<typeof pricePart>) => Prisma.Decimal) => parts.reduce((s, p) => s.plus(f(p.money)), ZERO);
  const allDelivered = parts.every((p) => p.spec.status === "delivered");

  await prisma.$transaction(async (tx: Tx) => {
    const isNew = (await tx.order.findUnique({ where: { id: orderId }, select: { id: true } })) === null;

    await tx.order.upsert({
      where: { id: orderId },
      update: {},
      create: {
        id: orderId, customerId: customer.id, customerEmail: customer.email, customerPhone: `+1${customer.phone}`,
        isMultiSeller: parts.length > 1, subtotal: sum((m) => m.subtotal), productDiscountTotal: sum((m) => m.productDiscount),
        couponDiscountTotal: sum((m) => m.couponDiscount), shippingTotal: sum((m) => m.shippingFee), taxTotal: sum((m) => m.taxAmount),
        grandTotal: sum((m) => m.total), paymentMethod: o.method,
        paymentStatus: o.method === "card" ? "paid" : allDelivered ? "paid" : "cod_pending",
        deliveryCode: o.deliveryCode, termsAcceptedAt: placedAt, placedAt, createdAt: placedAt,
      },
    });
    const a = customer.spec.address;
    await tx.orderAddress.upsert({
      where: { orderId_kind: { orderId, kind: "shipping" } },
      update: {},
      create: {
        orderId, kind: "shipping", sourceAddressId: customer.addressId, contactName: `${customer.spec.firstName} ${customer.spec.lastName}`,
        phoneCountryCode: "+1", phone: customer.phone, email: customer.email, addressType: "home",
        line1: a.line1, city: a.city, region: a.region, postalCode: a.postalCode, countryIso2: "US",
      },
    });

    for (const part of parts) {
      const { spec, money } = part;
      const storeId = ctx.storeIds.get(spec.store)!;
      const shippedAt = spec.shippedDaysAgo !== undefined ? daysAgo(spec.shippedDaysAgo) : null;
      const deliveredAt = spec.deliveredDaysAgo !== undefined ? daysAgo(spec.deliveredDaysAgo) : null;

      await tx.subOrder.upsert({
        where: { id: part.id },
        update: {},
        create: {
          id: part.id, orderId, storeId, partNo: part.index + 1, status: spec.status, shippingMethodId: SHIPPING_METHOD_ID,
          subtotal: money.subtotal, productDiscount: money.productDiscount, couponDiscount: money.couponDiscount,
          shippingFee: money.shippingFee, taxAmount: money.taxAmount, total: money.total, commissionRate: COMMISSION_RATE,
          commissionAmount: money.commissionAmount, sellerNetAmount: money.sellerNetAmount,
          estimatedDeliveryOn: dateOnly(new Date(placedAt.getTime() + 5 * DAY)), deliveredAt, createdAt: placedAt,
        },
      });

      for (const [li, l] of money.lines.entries()) {
        const id = sid(`order_item:${o.key}:${part.index}:${li}`);
        await tx.orderItem.upsert({
          where: { id },
          update: {},
          create: {
            id, subOrderId: part.id, productId: ctx.productIds.get(l.product.key)!,
            variantId: l.variant ? ctx.variantIds.get(`${l.product.key}:${l.variant.key}`)! : null,
            productName: l.product.name, variantLabel: l.variant?.label ?? null,
            sku: l.variant ? `${l.product.key.toUpperCase().slice(0, 24)}-${l.variant.key.toUpperCase()}` : l.product.key.toUpperCase().slice(0, 24),
            thumbnailFileId: sid(`file:products/${l.product.key}/thumb`), quantity: l.qty, unitPrice: l.unit,
            discountAmount: l.discount, lineTotal: l.lineTotal, status: "active", isDigital: false, createdAt: placedAt,
          },
        });
      }

      if (spec.coupon) {
        await tx.couponRedemption.upsert({
          where: { couponId_subOrderId: { couponId: ctx.couponId, subOrderId: part.id } },
          update: {},
          create: { id: sid(`redemption:${o.key}:${part.index}`), couponId: ctx.couponId, userId: customer.id, orderId, subOrderId: part.id, discountAmount: money.couponDiscount, createdAt: placedAt },
        });
      }

      if (shippedAt && spec.carrier) {
        const shipmentId = sid(`shipment:${o.key}:${part.index}`);
        const shipmentStatus: ShipmentStatus = deliveredAt ? "delivered" : "in_transit";
        await tx.shipment.upsert({
          where: { id: shipmentId },
          update: {},
          create: {
            id: shipmentId, subOrderId: part.id, carrierId: ctx.carrierIds.get(spec.carrier)!, trackingNumber: spec.tracking,
            shipsFromCity: STORES.find((s) => s.slug === spec.store)!.city, status: shipmentStatus, shippedAt, deliveredAt,
            etaAt: deliveredAt ?? new Date(shippedAt.getTime() + 3 * DAY), createdAt: new Date(shippedAt.getTime() - 2 * HOUR),
          },
        });
        if (isNew) {
          const events = [
            { eventCode: "label_created", description: "Shipping label created", at: new Date(shippedAt.getTime() - 2 * HOUR) },
            { eventCode: "picked_up", description: "Picked up by carrier", at: shippedAt },
            { eventCode: "in_transit", description: "In transit", at: new Date(shippedAt.getTime() + 12 * HOUR) },
            ...(deliveredAt
              ? [
                  { eventCode: "out_for_delivery", description: "Out for delivery", at: new Date(deliveredAt.getTime() - 6 * HOUR) },
                  { eventCode: "delivered", description: "Delivered", at: deliveredAt },
                ]
              : []),
          ].filter((e) => e.at <= now);
          await tx.shipmentEvent.createMany({
            data: events.map((e) => ({ shipmentId, eventCode: e.eventCode, description: e.description, occurredAt: e.at, source: "carrier_webhook" as const })),
          });
        }
      }

      if (!isNew) continue;

      // Status timeline up to the current status
      const stepAt: Partial<Record<SubOrderStatus, Date>> = {
        pending: placedAt,
        confirmed: new Date(placedAt.getTime() + HOUR),
        processing: new Date(placedAt.getTime() + 6 * HOUR),
        ...(shippedAt ? { shipped: shippedAt } : {}),
        ...(deliveredAt ? { out_for_delivery: new Date(deliveredAt.getTime() - 6 * HOUR), delivered: deliveredAt } : {}),
      };
      const steps = STATUS_FLOW.slice(0, STATUS_FLOW.indexOf(spec.status) + 1);
      await tx.subOrderStatusHistory.createMany({
        data: steps.map((to, i) => ({
          subOrderId: part.id, fromStatus: i === 0 ? null : steps[i - 1], toStatus: to,
          changedBy: i === 0 ? customer.id : ctx.ownerIds.get(spec.store)!, customerNotifiedAt: stepAt[to] ?? placedAt,
          createdAt: stepAt[to] ?? placedAt,
        })),
      });

      // Ledger (checkout posting): store side nets to seller_net_amount; platform side books the commission.
      const matured = deliveredAt !== null && deliveredAt.getTime() <= now.getTime() - PAYOUT_DELAY_DAYS * DAY;
      const status: LedgerStatus = matured ? "available" : o.method === "cod" && !deliveredAt ? "pending" : "on_hold";
      const availableAt = deliveredAt ? new Date(deliveredAt.getTime() + PAYOUT_DELAY_DAYS * DAY) : null;
      const base = { storeId, orderId, subOrderId: part.id, status, availableAt, createdAt: placedAt };
      const entries = [
        { ...base, account: "store" as const, entryType: "sale" as const, amount: money.subtotal.minus(money.productDiscount) },
        { ...base, account: "store" as const, entryType: "coupon_expense" as const, amount: money.couponDiscount.neg(), couponId: spec.coupon ? ctx.couponId : null },
        { ...base, account: "store" as const, entryType: "shipping_income" as const, amount: money.shippingFee },
        { ...base, account: "store" as const, entryType: "tax_collected" as const, amount: money.taxAmount },
        { ...base, account: "store" as const, entryType: "commission" as const, amount: money.commissionAmount.neg() },
        { ...base, account: "platform" as const, storeId: null, entryType: "commission" as const, amount: money.commissionAmount },
      ].filter((e) => !e.amount.isZero());
      await tx.ledgerEntry.createMany({ data: entries });
    }

    // Payments
    const paymentId = sid(`payment:${o.key}`);
    if (o.method === "card") {
      await tx.payment.upsert({
        where: { id: paymentId },
        update: {},
        create: {
          id: paymentId, orderId, provider: "stripe", method: "card", stripePaymentIntentId: `pi_seed_${o.key.replace(":", "_")}`,
          cardBrand: "visa", cardLast4: "4242", amount: sum((m) => m.total), currency: "USD", status: "succeeded",
          capturedAt: placedAt, createdAt: placedAt,
        },
      });
    } else {
      for (const part of parts.filter((p) => p.spec.status === "delivered")) {
        const id = sid(`payment:${o.key}:${part.index}`);
        const at = daysAgo(part.spec.deliveredDaysAgo!);
        await tx.payment.upsert({
          where: { id },
          update: {},
          create: { id, orderId, subOrderId: part.id, provider: "cod", method: "cod", amount: part.money.total, currency: "USD", status: "succeeded", capturedAt: at, createdAt: at },
        });
      }
    }
  });
}

/** Denormalised counters (doc §16: re-computable). Recomputed from source rows, so re-runs converge. */
async function recomputeCounters() {
  await prisma.$executeRaw`
    UPDATE products p SET
      rating_avg   = coalesce(r.avg, 0),
      review_count = coalesce(r.cnt, 0),
      order_count  = coalesce(s.orders, 0),
      units_sold   = coalesce(s.units, 0),
      wishlist_count = coalesce(w.cnt, 0)
    FROM products p2
    LEFT JOIN (SELECT product_id, round(avg(rating), 2) AS avg, count(*) AS cnt FROM product_reviews
               WHERE is_visible AND deleted_at IS NULL GROUP BY product_id) r ON r.product_id = p2.id
    LEFT JOIN (SELECT oi.product_id, count(DISTINCT oi.sub_order_id) AS orders, sum(oi.quantity) AS units
               FROM order_items oi JOIN sub_orders so ON so.id = oi.sub_order_id
               WHERE oi.status = 'active' AND so.status <> 'cancelled' GROUP BY oi.product_id) s ON s.product_id = p2.id
    LEFT JOIN (SELECT product_id, count(*) AS cnt FROM wishlist_items GROUP BY product_id) w ON w.product_id = p2.id
    WHERE p.id = p2.id`;
  await prisma.$executeRaw`
    UPDATE stores st SET
      product_count  = (SELECT count(*) FROM products p WHERE p.store_id = st.id AND p.deleted_at IS NULL),
      order_count    = (SELECT count(*) FROM sub_orders so WHERE so.store_id = st.id AND so.status <> 'cancelled'),
      rating_avg     = coalesce((SELECT round(avg(rating), 2) FROM product_reviews r WHERE r.store_id = st.id AND r.is_visible AND r.deleted_at IS NULL), 0),
      rating_count   = (SELECT count(*) FROM product_reviews r WHERE r.store_id = st.id AND r.is_visible AND r.deleted_at IS NULL),
      follower_count = (SELECT count(*) FROM store_followers f WHERE f.store_id = st.id)`;
  await prisma.$executeRaw`
    UPDATE coupons c SET usage_count = (SELECT count(*) FROM coupon_redemptions cr WHERE cr.coupon_id = c.id)`;
}

async function main() {
  const { adminId, roleIds } = await seedBase();
  console.log("Seeded base data.");
  if (process.env.SEED_DEMO === "1") {
    await seedDemo(adminId, roleIds);
    console.log("Seeded demo data.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
