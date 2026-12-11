import { Heart, Package, Warehouse } from "lucide-react";

export const ADMIN_PRODUCT_REPORT_TABS = [
  { label: "All products", href: "/admin/reports/products", icon: Package },
  { label: "Product stock", href: "/admin/reports/stock", icon: Warehouse },
  { label: "Wishlisted products", href: "/admin/reports/products?tab=wishlist", icon: Heart },
];
