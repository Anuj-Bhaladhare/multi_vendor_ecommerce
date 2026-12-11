import {
  ArrowLeftRight, Ban, BadgeCheck, Banknote, BellRing, Bike, Bot, Boxes, Building2, ChartColumn, CircleCheck,
  CircleQuestionMark, CircleX, Clock, CreditCard, FileText, Gem, Gift, HandCoins, House, IdCard, Image, Images, KeyRound,
  Landmark, Layers, LayoutDashboard, LifeBuoy, List, Mail, MailQuestionMark, MapPin, Megaphone, MessageSquareText,
  Monitor, Package, PackageCheck, PackageMinus, PackagePlus, Phone, Receipt, RefreshCw, Settings2, ShieldCheck,
  ShoppingBag, SlidersHorizontal, Star, Store, Tag, TicketPercent, TrendingUp, Truck, Undo2, Upload, UserPlus,
  UserRound, UserRoundPlus, Users, Wallet, Warehouse, Zap, Award, Inbox, Heart,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  icon: LucideIcon;
  /** Undefined = nav item exists in the design but the page is not designed yet. */
  href?: string;
  count?: string;
}
export interface NavGroup {
  heading: string;
  items: NavItem[];
}
export interface NavSection {
  key: string;
  label: string;
  icon: LucideIcon;
  groups: NavGroup[];
}

const orderStatusItems = (base: string): NavItem[] => [
  { label: "All orders", icon: List, href: base },
  { label: "Pending", icon: Clock, href: `${base}?status=pending` },
  { label: "Confirmed", icon: CircleCheck, href: `${base}?status=confirmed` },
  { label: "Packaging", icon: Package, href: `${base}?status=packaging` },
  { label: "Out for delivery", icon: Truck, href: `${base}?status=out-for-delivery` },
  { label: "Delivered", icon: PackageCheck, href: `${base}?status=delivered` },
  { label: "Returned", icon: Undo2, href: `${base}?status=returned` },
  { label: "Failed to deliver", icon: CircleX, href: `${base}?status=failed-to-deliver` },
  { label: "Canceled", icon: Ban, href: `${base}?status=canceled` },
];

export const VENDOR_NAV: NavSection[] = [
  { key: "home", label: "Home", icon: House, groups: [{ heading: "Overview", items: [{ label: "Dashboard", icon: LayoutDashboard, href: "/vendor" }, { label: "POS", icon: Monitor }] }] },
  {
    key: "products", label: "Products", icon: Package,
    groups: [{ heading: "Catalog", items: [
      { label: "All products", icon: Boxes, href: "/vendor/products" },
      { label: "Add product", icon: PackagePlus, href: "/vendor/products/new" },
      { label: "Bulk import", icon: Upload },
      { label: "Inventory", icon: Warehouse },
    ] }],
  },
  {
    key: "orders", label: "Orders", icon: ShoppingBag,
    groups: [{ heading: "Sales", items: orderStatusItems("/vendor/orders") }, { heading: "Refunds", items: [{ label: "Refund requests", icon: Receipt }] }],
  },
  {
    key: "reviews", label: "Reviews", icon: MessageSquareText,
    groups: [{ heading: "Feedback", items: [{ label: "Product reviews", icon: Star, href: "/vendor/reviews" }, { label: "Customer questions", icon: CircleQuestionMark }] }],
  },
  {
    key: "promo", label: "Marketing", icon: Megaphone,
    groups: [{ heading: "Promotion management", items: [{ label: "Coupons", icon: TicketPercent, href: "/vendor/coupons" }, { label: "Clearance sale", icon: Tag }] }],
  },
  {
    key: "reports", label: "Reports", icon: ChartColumn,
    groups: [{ heading: "Reports & analytics", items: [
      { label: "Transactions report", icon: ArrowLeftRight, href: "/vendor/reports/transactions" },
      { label: "Product report", icon: Package, href: "/vendor/reports/products" },
      { label: "Order report", icon: ShoppingBag, href: "/vendor/reports/orders" },
      { label: "Tax report", icon: Landmark },
    ] }],
  },
  { key: "delivery", label: "Delivery", icon: Users, groups: [{ heading: "Fulfilment", items: [{ label: "Delivery partners", icon: Bike }, { label: "Shipping zones", icon: MapPin }] }] },
  {
    key: "settings", label: "Settings", icon: Settings2,
    groups: [
      { heading: "Store", items: [{ label: "Store profile", icon: Store }, { label: "Payouts · Stripe", icon: CreditCard }, { label: "Team members", icon: Users }, { label: "Policies", icon: FileText }] },
      { heading: "Account", items: [{ label: "Profile information", icon: UserRound, href: "/vendor/profile" }, { label: "Change password", icon: KeyRound, href: "/vendor/password" }] },
    ],
  },
];

export const ADMIN_NAV: NavSection[] = [
  { key: "home", label: "Home", icon: House, groups: [{ heading: "Overview", items: [{ label: "Dashboard", icon: LayoutDashboard, href: "/admin" }, { label: "POS", icon: Monitor }] }] },
  {
    key: "orders", label: "Orders", icon: ShoppingBag,
    groups: [{ heading: "Orders", items: orderStatusItems("/admin/orders") }, { heading: "Refunds", items: [{ label: "Refund requests", icon: Receipt }] }],
  },
  {
    key: "catalog", label: "Catalog", icon: Package,
    groups: [
      { heading: "In-house products", items: [
        { label: "Product list", icon: List, href: "/admin/products" },
        { label: "Add new product", icon: PackagePlus, href: "/admin/products/new" },
        { label: "Limited stock", icon: PackageMinus },
        { label: "Restock requests", icon: BellRing },
        { label: "Bulk import", icon: Upload },
      ] },
      { heading: "Vendor products", items: [
        { label: "New product requests", icon: Clock, href: "/admin/vendor-products?status=new" },
        { label: "Update requests", icon: RefreshCw, href: "/admin/vendor-products?status=update" },
        { label: "Approved products", icon: BadgeCheck, href: "/admin/vendor-products?status=approved" },
        { label: "Denied products", icon: CircleX, href: "/admin/vendor-products?status=denied" },
      ] },
      { heading: "Organization", items: [{ label: "Categories", icon: Layers }, { label: "Brands", icon: Tag }, { label: "Product attributes", icon: SlidersHorizontal }, { label: "Product gallery", icon: Images }] },
    ],
  },
  {
    key: "people", label: "People", icon: Users,
    groups: [
      { heading: "Customers", items: [
        { label: "Customer list", icon: Users, href: "/admin/customers" },
        { label: "Customer reviews", icon: Star, href: "/admin/reviews" },
        { label: "Wallet", icon: Wallet }, { label: "Wallet bonus setup", icon: Gift }, { label: "Loyalty points", icon: Gem }, { label: "Subscribers", icon: Mail },
      ] },
      { heading: "Vendors", items: [
        { label: "Add new vendor", icon: UserPlus, href: "/admin/vendors/new" },
        { label: "Vendor list", icon: Store, href: "/admin/vendors" },
        { label: "Vendor withdraws", icon: Banknote },
      ] },
      { heading: "Delivery", items: [{ label: "Delivery partners", icon: Bike }, { label: "Add delivery partner", icon: UserRoundPlus }, { label: "Partner withdraws", icon: HandCoins }, { label: "Emergency contacts", icon: Phone }] },
      { heading: "Team", items: [{ label: "Employees", icon: IdCard }, { label: "Roles & permissions", icon: ShieldCheck }] },
      { heading: "Support", items: [{ label: "Support tickets", icon: LifeBuoy }, { label: "AI support agent", icon: Bot }, { label: "Contact form", icon: MailQuestionMark }] },
    ],
  },
  { key: "promo", label: "Marketing", icon: Megaphone, groups: [{ heading: "Promotions", items: [{ label: "Banners", icon: Image }, { label: "Coupons", icon: TicketPercent }, { label: "Flash deals", icon: Zap }] }] },
  {
    key: "reports", label: "Reports", icon: ChartColumn,
    groups: [
      { heading: "Finance", items: [{ label: "Earnings", icon: TrendingUp, href: "/admin/reports/earnings" }, { label: "Transactions", icon: ArrowLeftRight }] },
      { heading: "Operations", items: [
        { label: "Product report", icon: Package, href: "/admin/reports/products" },
        { label: "Product stock", icon: Warehouse, href: "/admin/reports/stock" },
        { label: "Order report", icon: ShoppingBag, href: "/admin/reports/orders" },
      ] },
      { heading: "Tax", items: [{ label: "Admin tax report", icon: Landmark }, { label: "Vendor VAT report", icon: Receipt }] },
    ],
  },
  { key: "settings", label: "Settings", icon: Settings2, groups: [{ heading: "System", items: [{ label: "Business setup", icon: Building2 }, { label: "Payments · Stripe", icon: CreditCard }, { label: "Roles & admins", icon: ShieldCheck }, { label: "Policies", icon: FileText }] }] },
];

export interface AccountNavItem {
  key: string;
  label: string;
  icon: LucideIcon;
  href: string;
}

export const ACCOUNT_NAV: AccountNavItem[] = [
  { key: "profile", label: "Profile info", icon: UserRound, href: "/account" },
  { key: "orders", label: "My orders", icon: Package, href: "/account/orders" },
  { key: "restock", label: "Restock requests", icon: BellRing, href: "/account/restock" },
  { key: "wishlist", label: "Wishlist", icon: Heart, href: "/account/wishlist" },
  { key: "wallet", label: "My wallet", icon: Wallet, href: "/account/wallet" },
  { key: "loyalty", label: "Loyalty points", icon: Award, href: "/account/loyalty" },
  { key: "inbox", label: "Inbox", icon: Inbox, href: "/account/chat" },
  { key: "addresses", label: "My addresses", icon: MapPin, href: "/account/addresses" },
  { key: "support", label: "Support tickets", icon: LifeBuoy, href: "/account/support" },
  { key: "refer", label: "Refer & earn", icon: Gift, href: "/account/refer" },
  { key: "coupons", label: "Coupons", icon: TicketPercent, href: "/account/coupons" },
  { key: "track", label: "Track order", icon: Truck, href: "/account/track" },
];

export type DashboardVariant = "vendor" | "admin";
export const NAV_BY_VARIANT: Record<DashboardVariant, NavSection[]> = { vendor: VENDOR_NAV, admin: ADMIN_NAV };

/** Finds the nav item whose href best matches the current path + query. */
export function matchNav(sections: NavSection[], pathname: string, search: string): { section: NavSection; item: NavItem } | null {
  let best: { section: NavSection; item: NavItem; score: number } | null = null;
  const params = new URLSearchParams(search);
  for (const section of sections) {
    for (const group of section.groups) {
      for (const item of group.items) {
        if (!item.href) continue;
        const [path, query] = item.href.split("?");
        const pathMatch = pathname === path || (path.split("/").length > 2 && pathname.startsWith(`${path}/`));
        if (!pathMatch) continue;
        let score = path.length * 10;
        if (query) {
          const q = new URLSearchParams(query);
          const ok = [...q.entries()].every(([k, v]) => params.get(k) === v);
          if (!ok) continue;
          score += 5;
        } else if (pathname === path) {
          score += 1;
        }
        if (!best || score > best.score) best = { section, item, score };
      }
    }
  }
  return best && { section: best.section, item: best.item };
}
