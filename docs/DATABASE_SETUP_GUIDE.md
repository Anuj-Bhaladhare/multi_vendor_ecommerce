# Stoa Marketplace - Database Setup Guide

## Quick Start

### 1. Prerequisites
- PostgreSQL 12+ installed and running
- Database `tech_team_user` created
- `DATABASE_URL` configured in `.env`

### 2. Initialize Database

```bash
# Generate Prisma Client (if not already done)
npm run db:generate

# Create database schema
npx prisma migrate dev --name init

# View database in Prisma Studio
npm run db:studio
```

### 3. Verify Connection

```bash
npm run db:validate
```

---

## Database Schema Overview

### 19 Main Tables

```
Core Users:
├── users (customers, vendors, admins)
├── vendors (store information)
└── admins (admin permissions)

Products:
├── categories (product categories)
├── products (product listings)
└── product_updates (pending edits)

Shopping:
├── cart_items (shopping carts)
├── orders (customer orders, split per vendor)
├── order_items (items in orders)
├── payments (payment information)
└── shipments (shipping/tracking)

User Data:
├── addresses (shipping addresses)
└── wishlist_items (favorites)

Community:
├── reviews (product reviews)
├── vendor_reviews (vendor reviews)
├── messages (user messages)
└── support_tickets (customer support)

Business:
├── coupons (discount codes)
└── vendor_reports (analytics)
```

---

## Key Relationships

### Multi-Vendor Order Splitting

```
Customer → 1 Order per Vendor → Order Items → Products
```

**Example:** A customer buys from 3 vendors → 3 separate Order records

```sql
-- Customer orders from 3 vendors
SELECT COUNT(*) FROM orders WHERE user_id = 'user_123';
-- Result: 3 (one per vendor)
```

### Product Status Workflow

```
NEW → PENDING → APPROVED → LIVE
                     ↓
                REJECTED → ARCHIVED
```

**Pending Updates:**
- Vendor edits product → stored in `product_updates`
- Product remains unchanged until admin approval
- Admin approves/denies the update

### Order Status Lifecycle

```
PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED
                           ↓
                      CANCELLED/RETURNED
```

---

## Common Database Operations

### Finding Data

```typescript
// Get user with orders
const user = await prisma.user.findUnique({
  where: { email: "customer@example.com" },
  include: { orders: true }
});

// Get vendor's products
const products = await prisma.product.findMany({
  where: { vendorId: "vendor_123" },
  include: { category: true }
});

// Get approved products in category
const products = await prisma.product.findMany({
  where: {
    status: "APPROVED",
    categoryId: "category_123"
  },
  include: { vendor: true }
});

// Get pending orders
const orders = await prisma.order.findMany({
  where: { status: "PENDING" },
  include: { items: true }
});
```

### Creating Data

```typescript
// Create customer
const customer = await prisma.user.create({
  data: {
    email: "customer@example.com",
    password: "hashed_password",
    firstName: "John",
    lastName: "Doe",
    role: "CUSTOMER"
  }
});

// Create product
const product = await prisma.product.create({
  data: {
    vendorId: "vendor_123",
    categoryId: "category_456",
    name: "Product Name",
    slug: "product-name",
    price: 9999, // $99.99 in cents
    quantity: 100,
    status: "PENDING"
  }
});

// Create order
const order = await prisma.order.create({
  data: {
    userId: "user_123",
    vendorId: "vendor_456",
    orderNumber: "ORD-20231211-001",
    subtotal: 50000,
    total: 55000,
    status: "PENDING",
    shippingAddress: JSON.stringify({
      addressLine1: "123 Main St",
      city: "New York",
      state: "NY",
      country: "USA",
      zipCode: "10001"
    })
  }
});
```

### Updating Data

```typescript
// Update product status
await prisma.product.update({
  where: { id: "product_123" },
  data: { status: "APPROVED" }
});

// Update order status
await prisma.order.update({
  where: { id: "order_123" },
  data: { status: "SHIPPED" }
});

// Add payment to order
await prisma.payment.create({
  data: {
    orderId: "order_123",
    amount: 55000,
    status: "COMPLETED",
    stripePaymentId: "pi_xxx"
  }
});

// Add shipment
await prisma.shipment.create({
  data: {
    orderId: "order_123",
    trackingNumber: "TRK123456",
    carrier: "FedEx"
  }
});
```

### Querying with Relationships

```typescript
// Get order with full details
const order = await prisma.order.findUnique({
  where: { id: "order_123" },
  include: {
    items: {
      include: { product: true }
    },
    vendor: true,
    user: true,
    payment: true,
    shipment: true
  }
});

// Get vendor with products and orders
const vendor = await prisma.vendor.findUnique({
  where: { id: "vendor_123" },
  include: {
    products: { where: { status: "APPROVED" } },
    orders: { where: { status: "DELIVERED" } }
  }
});

// Get product reviews with reviewer info
const reviews = await prisma.review.findMany({
  where: { productId: "product_123" },
  include: {
    user: { select: { firstName: true, avatar: true } },
    product: { select: { name: true } }
  }
});
```

### Filtering & Search

```typescript
// Search products by name
const results = await prisma.product.findMany({
  where: {
    name: { contains: "laptop", mode: "insensitive" },
    status: "APPROVED"
  }
});

// Get orders in date range
const orders = await prisma.order.findMany({
  where: {
    vendorId: "vendor_123",
    createdAt: {
      gte: new Date("2023-12-01"),
      lte: new Date("2023-12-31")
    }
  }
});

// Get pending reviews for approval
const reviews = await prisma.review.findMany({
  where: {
    status: "PENDING"
  },
  orderBy: { createdAt: "asc" }
});
```

### Aggregations

```typescript
// Count products by vendor
const count = await prisma.product.count({
  where: { vendorId: "vendor_123" }
});

// Get total sales
const orders = await prisma.order.findMany({
  where: {
    vendorId: "vendor_123",
    status: "DELIVERED",
    payment: { status: "COMPLETED" }
  },
  select: { total: true }
});

const totalSales = orders.reduce((sum, order) => sum + order.total, 0);

// Get vendor rating
const reviews = await prisma.vendorReview.findMany({
  where: { vendorId: "vendor_123" },
  select: { rating: true }
});

const avgRating = reviews.length > 0
  ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
  : 0;
```

---

## Utility Functions

The project includes pre-built database utilities in:

### Product Operations
**File:** `src/features/products/db.ts`

```typescript
import {
  getProductById,
  getProductBySlug,
  getProductsByVendor,
  getApprovedProducts,
  searchProducts,
  getPendingProducts,
  approveProduct,
  rejectProduct,
  updateProductStock,
  incrementProductRating
} from "@/features/products/db";
```

### Order Operations
**File:** `src/features/orders/db.ts`

```typescript
import {
  getUserOrders,
  getOrderById,
  getVendorOrders,
  updateOrderStatus,
  getTotalVendorEarnings,
  getRecentOrders
} from "@/features/orders/db";
```

---

## Money Handling

All monetary values are stored in **cents** (integers) to avoid floating-point precision issues.

```typescript
// Store prices
const price = 9999; // $99.99

// Display prices
function formatMoney(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

console.log(formatMoney(9999)); // Output: $99.99

// In Prisma queries
const product = await prisma.product.create({
  data: {
    price: 9999,        // $99.99
    compareAtPrice: 14999 // $149.99
  }
});
```

---

## Enums

### UserRole
- `CUSTOMER` - Regular customer
- `VENDOR` - Marketplace seller
- `ADMIN` - Marketplace administrator

### ProductStatus
- `PENDING` - Awaiting approval
- `APPROVED` - Live on marketplace
- `REJECTED` - Denied by admin
- `ARCHIVED` - Removed from sale

### OrderStatus
- `PENDING` - Awaiting confirmation
- `CONFIRMED` - Confirmed by vendor
- `PROCESSING` - Being prepared
- `SHIPPED` - On its way
- `DELIVERED` - Arrived at customer
- `CANCELLED` - Cancelled
- `RETURNED` - Returned by customer

### PaymentStatus
- `PENDING` - Processing
- `COMPLETED` - Successful
- `FAILED` - Failed
- `REFUNDED` - Refunded

### ReviewStatus
- `PENDING` - Awaiting approval
- `APPROVED` - Published
- `REJECTED` - Rejected

### TicketStatus
- `OPEN` - New ticket
- `IN_PROGRESS` - Being handled
- `RESOLVED` - Resolved
- `CLOSED` - Closed

### TicketPriority
- `LOW` - Low priority
- `MEDIUM` - Standard priority
- `HIGH` - High priority
- `URGENT` - Requires immediate attention

---

## Transactions

For operations that must succeed together:

```typescript
// Create order with items and payment atomically
const order = await prisma.$transaction(async (tx) => {
  const newOrder = await tx.order.create({
    data: {
      userId: "user_123",
      vendorId: "vendor_456",
      orderNumber: "ORD-123",
      subtotal: 50000,
      total: 55000
    }
  });

  // Add items
  await tx.orderItem.createMany({
    data: [
      { orderId: newOrder.id, productId: "prod_1", quantity: 2, price: 25000, total: 50000 }
    ]
  });

  // Add payment
  await tx.payment.create({
    data: {
      orderId: newOrder.id,
      amount: 55000,
      status: "COMPLETED"
    }
  });

  return newOrder;
});
```

---

## Indexes

The schema includes strategic indexes for query performance:

| Table | Indexes |
|-------|---------|
| `users` | `email`, `role` |
| `vendors` | `userId`, `storeSlug`, `isApproved` |
| `products` | `vendorId`, `categoryId`, `slug`, `status` |
| `orders` | `userId`, `vendorId`, `status`, `orderNumber`, `createdAt` |
| `cart_items` | `userId`, `productId` |
| `addresses` | `userId` |
| `wishlist_items` | `userId` |
| `reviews` | `productId`, `userId`, `status` |
| `messages` | `senderId`, `receiverId`, `conversationId`, `isRead` |
| `support_tickets` | `userId`, `status`, `priority` |

---

## Migrations

### View all migrations
```bash
npx prisma migrate status
```

### Create a new migration
```bash
npx prisma migrate dev --name descriptive_name
```

### Apply migrations to production
```bash
npx prisma migrate deploy
```

### Reset database (dev only)
```bash
npx prisma migrate reset
```

---

## Troubleshooting

### Connection Issues
```bash
# Test connection
npm run db:validate

# Check DATABASE_URL in .env
cat .env
```

### Prisma Client Not Found
```bash
# Regenerate Prisma Client
npm run db:generate
```

### TypeScript Errors
```bash
# Clear and regenerate
npm run db:generate
npm run typecheck
```

### Database Schema Out of Sync
```bash
# View pending changes
npx prisma migrate status

# Create migration for changes
npx prisma migrate dev --name fix_schema
```

---

## Performance Tips

1. **Use `select` to fetch only needed fields**
   ```typescript
   const products = await prisma.product.findMany({
     select: { id: true, name: true, price: true },
     where: { status: "APPROVED" }
   });
   ```

2. **Use `include` for relationships**
   ```typescript
   const order = await prisma.order.findUnique({
     where: { id: "order_123" },
     include: { items: true, payment: true }
   });
   ```

3. **Use pagination for large datasets**
   ```typescript
   const products = await prisma.product.findMany({
     skip: (page - 1) * limit,
     take: limit,
     orderBy: { createdAt: "desc" }
   });
   ```

4. **Index frequently queried columns** (already done in schema)

5. **Use transactions for multi-step operations**
   ```typescript
   await prisma.$transaction([operation1, operation2]);
   ```

---

## Resources

- [Prisma Documentation](https://www.prisma.io/docs/)
- [Database Schema Reference](./DATABASE_SCHEMA.md)
- [Prisma Query Examples](https://www.prisma.io/docs/concepts/components/prisma-client/crud)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

## Support

For database-related questions:
1. Check this guide
2. Review the schema documentation
3. Run `npm run db:studio` for visual inspection
4. Check Prisma logs: `DEBUG=prisma:* npm run dev`
