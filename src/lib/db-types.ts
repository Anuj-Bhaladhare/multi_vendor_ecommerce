import type {
  User,
  Vendor,
  Product,
  Order,
  OrderItem,
  Review,
  Payment,
  CartItem,
  Address,
  WishlistItem,
  Category,
} from "@/generated/prisma/client";

// Product with vendor information
export type ProductWithVendor = Product & {
  vendor: Vendor;
};

// Product with vendor and category
export type ProductWithDetails = Product & {
  vendor: Vendor;
  category: Category;
};

// Order with items and vendor
export type OrderWithItems = Order & {
  items: OrderItem[];
  vendor: Vendor;
  payment: Payment | null;
};

// Vendor with rating stats
export type VendorWithStats = Vendor & {
  _count?: {
    products: number;
    orders: number;
  };
};

// User with related data
export type UserProfile = User & {
  vendor?: Vendor | null;
  addresses: Address[];
};

// Cart item with product details
export type CartItemWithProduct = CartItem & {
  product: Product & {
    vendor: Vendor;
  };
};

// Review with product info
export type ReviewWithProduct = Review & {
  product: Product;
};

// Money formatting utility types
export type MoneyValue = {
  cents: number;
  formatted: string;
  display: string;
};

export type PriceInfo = {
  current: MoneyValue;
  compare?: MoneyValue;
  discount?: {
    amount: MoneyValue;
    percentage: number;
  };
};
