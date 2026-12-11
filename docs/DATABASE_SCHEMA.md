# Stoa Marketplace - Database Schema Documentation

## Overview

The Stoa marketplace database is designed to support a multi-vendor ecommerce platform with comprehensive features for customers, vendors, and administrators. The schema uses PostgreSQL and is managed through Prisma ORM.

**Database:** `tech_team_user` (PostgreSQL)  
**Schema Provider:** Prisma 7.10.1 with PostgreSQL adapter

---

## Core Entities

### 1. Users (`users` table)

Represents all system users (customers, vendors, admins).

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `email` | String | Unique email address |
| `password` | String | Hashed password |
| `firstName` | String | First name |
| `lastName` | String | Last name |
| `phone` | String | Phone number |
| `avatar` | String | Avatar URL |
| `role` | Enum | CUSTOMER, VENDOR, or ADMIN |
| `isActive` | Boolean | Account activation status |
| `emailVerified` | DateTime | Email verification timestamp |
| `createdAt` | DateTime | Account creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Indexes:** `email`, `role`

**Relations:**
- One-to-one with `Vendor` (if user is a vendor)
- One-to-one with `Admin` (if user is an admin)
- One-to-many with `Order` (customer orders)
- One-to-many with `Review` (product reviews)
- One-to-many with `Address` (shipping addresses)
- One-to-many with `CartItem` (shopping cart)
- One-to-many with `WishlistItem` (wishlist)
- One-to-many with `SupportTicket` (support requests)
- One-to-many with `Message` (messages sent)

---

### 2. Vendors (`vendors` table)

Store/vendor information and details.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `userId` | String | Foreign key to User (unique) |
| `storeName` | String | Official store name |
| `storeSlug` | String | URL-friendly store identifier |
| `description` | String | Store description |
| `logo` | String | Store logo URL |
| `banner` | String | Store banner image URL |
| `isApproved` | Boolean | Marketplace approval status |
| `rating` | Float | Average vendor rating |
| `totalReviews` | Int | Number of vendor reviews |
| `phone` | String | Business phone |
| `email` | String | Business email |
| `address` | String | Business address line 1 |
| `city` | String | City |
| `state` | String | State/Province |
| `country` | String | Country |
| `zipCode` | String | Postal code |
| `taxId` | String | Tax identification number |
| `bankAccountNumber` | String | Bank account (encrypted) |
| `bankName` | String | Bank name |
| `verified` | Boolean | Vendor identity verification |
| `verifiedAt` | DateTime | Verification timestamp |
| `createdAt` | DateTime | Account creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Indexes:** `userId`, `storeSlug`, `isApproved`

**Relations:**
- Many-to-one with `User` (vendor account owner)
- One-to-many with `Product` (vendor products)
- One-to-many with `Order` (vendor orders)
- One-to-many with `Coupon` (vendor-specific coupons)
- One-to-many with `VendorReview` (customer reviews of vendor)
- One-to-many with `VendorReport` (vendor analytics)

---

### 3. Admin (`admins` table)

Administrative user permissions and details.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `userId` | String | Foreign key to User (unique) |
| `permissionLevel` | Int | Permission level (1=basic, 2=moderate, 3=full) |
| `createdAt` | DateTime | Creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Indexes:** `userId`

**Relations:**
- Many-to-one with `User` (admin account owner)

---

## Product Catalog

### 4. Categories (`categories` table)

Product categories with hierarchical support.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `name` | String | Category name (unique) |
| `slug` | String | URL-friendly identifier (unique) |
| `description` | String | Category description |
| `image` | String | Category image URL |
| `parentId` | String | Parent category ID (for subcategories) |
| `isActive` | Boolean | Category visibility |
| `displayOrder` | Int | Sorting order |
| `createdAt` | DateTime | Creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Indexes:** `slug`, `parentId`

**Relations:**
- Self-referencing (parent/child categories)
- One-to-many with `Product` (products in category)

---

### 5. Products (`products` table)

Product listings with vendor ownership and status tracking.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `vendorId` | String | Foreign key to Vendor |
| `categoryId` | String | Foreign key to Category |
| `name` | String | Product name |
| `slug` | String | URL-friendly product identifier |
| `description` | String | Detailed product description |
| `price` | Int | Sale price in cents |
| `compareAtPrice` | Int | Original/MRP price in cents |
| `sku` | String | Stock keeping unit |
| `quantity` | Int | Available stock |
| `status` | Enum | PENDING, APPROVED, REJECTED, ARCHIVED |
| `images` | String[] | JSON array of image URLs |
| `rating` | Float | Average product rating |
| `totalReviews` | Int | Number of reviews |
| `denyReason` | String | Reason for rejection (if rejected) |
| `pendingUpdate` | ProductUpdate? | Pending update (if any) |
| `requestKind` | String | Type of pending request ("update") |
| `isActive` | Boolean | Product visibility |
| `createdAt` | DateTime | Creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Indexes:** `vendorId`, `categoryId`, `slug`, `status`

**Unique:** `(vendorId, slug)` - Vendor can't have duplicate slugs

**Relations:**
- Many-to-one with `Vendor` (product owner)
- Many-to-one with `Category` (product category)
- One-to-one with `ProductUpdate` (pending edits)
- One-to-many with `CartItem` (in shopping carts)
- One-to-many with `OrderItem` (in orders)
- One-to-many with `Review` (product reviews)
- One-to-many with `WishlistItem` (in wishlists)

---

### 6. Product Updates (`product_updates` table)

Tracks pending product updates awaiting admin approval.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `productId` | String | Foreign key to Product (unique) |
| `name` | String | Proposed product name |
| `description` | String | Proposed description |
| `price` | Int | Proposed price in cents |
| `compareAtPrice` | Int | Proposed original price |
| `sku` | String | Proposed SKU |
| `images` | String[] | Proposed images (JSON array) |
| `requestedAt` | DateTime | Update request timestamp |
| `createdAt` | DateTime | Creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Relations:**
- One-to-one with `Product` (the product being updated)

---

## Shopping & Orders

### 7. Cart Items (`cart_items` table)

User shopping cart items.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `userId` | String | Foreign key to User |
| `productId` | String | Foreign key to Product |
| `quantity` | Int | Number of items |
| `createdAt` | DateTime | Added to cart timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Indexes:** `userId`, `productId`

**Unique:** `(userId, productId)` - Only one cart entry per product per user

**Relations:**
- Many-to-one with `User` (cart owner)
- Many-to-one with `Product` (product in cart)

---

### 8. Orders (`orders` table)

Customer orders, split per vendor for fulfillment.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `userId` | String | Foreign key to User (customer) |
| `vendorId` | String | Foreign key to Vendor (seller) |
| `orderNumber` | String | Human-readable order ID (unique) |
| `status` | Enum | PENDING, CONFIRMED, PROCESSING, SHIPPED, DELIVERED, CANCELLED, RETURNED |
| `subtotal` | Int | Items total in cents |
| `tax` | Int | Tax amount in cents |
| `shippingCost` | Int | Shipping cost in cents |
| `total` | Int | Final total in cents |
| `shippingAddress` | String | Delivery address (JSON formatted) |
| `notes` | String | Customer notes |
| `trackingNumber` | String | Shipment tracking number |
| `createdAt` | DateTime | Order creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Indexes:** `userId`, `vendorId`, `status`, `orderNumber`, `createdAt`

**Relations:**
- Many-to-one with `User` (customer)
- Many-to-one with `Vendor` (seller)
- One-to-many with `OrderItem` (items in order)
- One-to-one with `Payment` (order payment)
- One-to-one with `Shipment` (order shipment)

---

### 9. Order Items (`order_items` table)

Individual items in an order.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `orderId` | String | Foreign key to Order |
| `productId` | String | Foreign key to Product |
| `quantity` | Int | Quantity ordered |
| `price` | Int | Price per unit at order time (cents) |
| `total` | Int | Subtotal (quantity × price) in cents |
| `createdAt` | DateTime | Creation timestamp |

**Indexes:** `orderId`, `productId`

**Relations:**
- Many-to-one with `Order` (parent order)
- Many-to-one with `Product` (product ordered)

---

## Payments & Shipping

### 10. Payments (`payments` table)

Order payment information and status.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `orderId` | String | Foreign key to Order (unique) |
| `amount` | Int | Payment amount in cents |
| `currency` | String | Currency code (default: USD) |
| `status` | Enum | PENDING, COMPLETED, FAILED, REFUNDED |
| `stripePaymentId` | String | Stripe payment ID |
| `stripeSessionId` | String | Stripe session ID |
| `method` | String | Payment method ("stripe", "card", etc) |
| `failureReason` | String | Reason for payment failure |
| `createdAt` | DateTime | Payment creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Indexes:** `orderId`, `stripePaymentId`, `status`

**Unique:** `orderId` - One payment per order

**Relations:**
- One-to-one with `Order` (order being paid for)

---

### 11. Shipments (`shipments` table)

Order shipment and delivery tracking.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `orderId` | String | Foreign key to Order (unique) |
| `trackingNumber` | String | Carrier tracking number |
| `carrier` | String | Shipping carrier name |
| `estimatedDelivery` | DateTime | Estimated delivery date |
| `actualDelivery` | DateTime | Actual delivery date |
| `createdAt` | DateTime | Shipment creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Indexes:** `orderId`, `trackingNumber`

**Unique:** `orderId` - One shipment per order

**Relations:**
- One-to-one with `Order` (order being shipped)

---

## User Profiles

### 12. Addresses (`addresses` table)

User shipping and billing addresses.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `userId` | String | Foreign key to User |
| `label` | String | Address label ("Home", "Work", etc) |
| `firstName` | String | Recipient first name |
| `lastName` | String | Recipient last name |
| `phone` | String | Recipient phone |
| `addressLine1` | String | Street address |
| `addressLine2` | String | Apartment/Suite number |
| `city` | String | City |
| `state` | String | State/Province |
| `country` | String | Country |
| `zipCode` | String | Postal code |
| `isDefault` | Boolean | Default address flag |
| `createdAt` | DateTime | Creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Indexes:** `userId`

**Relations:**
- Many-to-one with `User` (address owner)

---

### 13. Wishlist Items (`wishlist_items` table)

User wishlist/favorites.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `userId` | String | Foreign key to User |
| `productId` | String | Foreign key to Product |
| `createdAt` | DateTime | Added to wishlist timestamp |

**Indexes:** `userId`

**Unique:** `(userId, productId)` - Each product once per user

**Relations:**
- Many-to-one with `User` (wishlist owner)
- Many-to-one with `Product` (wishlist item)

---

## Reviews & Ratings

### 14. Reviews (`reviews` table)

Product reviews and ratings from customers.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `productId` | String | Foreign key to Product |
| `userId` | String | Foreign key to User (reviewer) |
| `orderId` | String | Foreign key to Order (purchase proof) |
| `rating` | Int | Rating (1-5) |
| `title` | String | Review title |
| `comment` | String | Review text |
| `status` | Enum | PENDING, APPROVED, REJECTED |
| `images` | String[] | Review images (JSON array) |
| `helpful` | Int | Helpful votes count |
| `unhelpful` | Int | Unhelpful votes count |
| `createdAt` | DateTime | Creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Indexes:** `productId`, `userId`, `status`

**Unique:** `(productId, userId, orderId)` - One review per product per user per order

**Relations:**
- Many-to-one with `Product` (product reviewed)
- Many-to-one with `User` (reviewer)

---

### 15. Vendor Reviews (`vendor_reviews` table)

Customer reviews of vendors/sellers.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `vendorId` | String | Foreign key to Vendor |
| `userId` | String | Foreign key to User (reviewer) |
| `orderId` | String | Foreign key to Order (purchase proof) |
| `rating` | Int | Rating (1-5) |
| `comment` | String | Review text |
| `createdAt` | DateTime | Creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Indexes:** `vendorId`

**Unique:** `(vendorId, userId, orderId)` - One review per vendor per user per order

**Relations:**
- Many-to-one with `Vendor` (vendor reviewed)

---

## Promotions

### 16. Coupons (`coupons` table)

Discount codes and promotional coupons.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `vendorId` | String | Foreign key to Vendor (null = global) |
| `code` | String | Coupon code (unique) |
| `description` | String | Coupon description |
| `discountType` | String | "percentage" or "fixed" |
| `discountValue` | Int | Discount amount/percentage |
| `minOrderAmount` | Int | Minimum order amount in cents |
| `maxUses` | Int | Usage limit (null = unlimited) |
| `currentUses` | Int | Current usage count |
| `validFrom` | DateTime | Coupon start date |
| `validUntil` | DateTime | Coupon expiration date |
| `isActive` | Boolean | Active status |
| `createdAt` | DateTime | Creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Indexes:** `code`, `vendorId`, `isActive`

**Relations:**
- Many-to-one with `Vendor` (vendor-specific coupon, nullable)

---

## Communication

### 17. Messages (`messages` table)

User-to-user and support messages.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `senderId` | String | Foreign key to User (sender) |
| `receiverId` | String | Foreign key to User (recipient) |
| `conversationId` | String | Conversation/thread ID |
| `content` | String | Message content |
| `attachments` | String[] | File URLs (JSON array) |
| `isRead` | Boolean | Message read status |
| `createdAt` | DateTime | Creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Indexes:** `senderId`, `receiverId`, `conversationId`, `isRead`

**Relations:**
- Many-to-one with `User` (sender)

---

### 18. Support Tickets (`support_tickets` table)

Customer support requests.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `userId` | String | Foreign key to User (requester) |
| `orderId` | String | Related order (optional) |
| `subject` | String | Ticket subject |
| `description` | String | Ticket description |
| `attachments` | String[] | Attached files (JSON array) |
| `status` | Enum | OPEN, IN_PROGRESS, RESOLVED, CLOSED |
| `priority` | Enum | LOW, MEDIUM, HIGH, URGENT |
| `resolution` | String | Resolution details |
| `createdAt` | DateTime | Creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Indexes:** `userId`, `status`, `priority`

**Relations:**
- Many-to-one with `User` (ticket creator)

---

## Analytics & Reporting

### 19. Vendor Reports (`vendor_reports` table)

Vendor analytics and reporting data.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Primary key |
| `vendorId` | String | Foreign key to Vendor |
| `reportType` | String | "sales", "orders", "products", "stock" |
| `dateRange` | String | Date range as JSON {from, to} |
| `data` | String | Report data (JSON) |
| `createdAt` | DateTime | Report generation timestamp |

**Indexes:** `vendorId`, `reportType`

**Relations:**
- Many-to-one with `Vendor` (report owner)

---

## Enums

### UserRole
- `CUSTOMER` - Regular customer
- `VENDOR` - Marketplace seller
- `ADMIN` - Marketplace administrator

### ProductStatus
- `PENDING` - Awaiting admin approval
- `APPROVED` - Live on marketplace
- `REJECTED` - Denied by admin
- `ARCHIVED` - Removed from sale

### OrderStatus
- `PENDING` - Order placed, awaiting confirmation
- `CONFIRMED` - Order confirmed by vendor
- `PROCESSING` - Order being prepared
- `SHIPPED` - Order shipped
- `DELIVERED` - Order delivered
- `CANCELLED` - Order cancelled
- `RETURNED` - Product returned

### PaymentStatus
- `PENDING` - Payment awaiting processing
- `COMPLETED` - Payment successful
- `FAILED` - Payment failed
- `REFUNDED` - Payment refunded

### ReviewStatus
- `PENDING` - Review awaiting approval
- `APPROVED` - Review published
- `REJECTED` - Review rejected

### TicketStatus
- `OPEN` - New ticket
- `IN_PROGRESS` - Being handled
- `RESOLVED` - Issue resolved
- `CLOSED` - Ticket closed

### TicketPriority
- `LOW` - Low priority
- `MEDIUM` - Standard priority
- `HIGH` - High priority
- `URGENT` - Requires immediate attention

---

## Key Design Patterns

### 1. **Multi-Vendor Order Splitting**
Orders are stored once per vendor. If a customer buys from 3 vendors, 3 separate `Order` records are created, each with its own `vendorId`. This simplifies vendor fulfillment management.

### 2. **Money in Cents**
All monetary values (`price`, `total`, `amount`) are stored as integers in cents to avoid floating-point precision issues.

### 3. **Status Enums**
Status fields use PostgreSQL enums for type safety and query performance.

### 4. **Soft Deletes via Status**
Products aren't deleted; their status is set to `ARCHIVED`. Users aren't deleted; `isActive` is set to `false`.

### 5. **Product Updates Workflow**
When a vendor edits a live product, the changes are stored in `ProductUpdate` with `status=PENDING` awaiting admin approval. The live product remains unchanged.

### 6. **JSON Fields**
Complex, flexible data (addresses, images, file attachments, analytics data) are stored as JSON strings in VARCHAR columns.

### 7. **Composite Unique Constraints**
- `(vendorId, slug)` for products - prevents duplicate product slugs per vendor
- `(userId, productId)` for cart/wishlist - prevents duplicates
- `(productId, userId, orderId)` for reviews - ensures one review per purchase

---

## Migrations

To initialize the database:

```bash
npm run db:push
```

To view the database:

```bash
npm run db:studio
```

---

## Future Enhancements

- Inventory/stock tracking
- Multi-currency support
- Affiliate system
- Subscription products
- Digital products/downloads
- Gift cards
- Loyalty program
- Wallet/account balance system
- Tax calculation engine
- Advanced analytics
- Email templates and audit logs
