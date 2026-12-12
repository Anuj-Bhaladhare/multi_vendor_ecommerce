-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "citext";

-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- CreateEnum
CREATE TYPE "user_status" AS ENUM ('active', 'blocked', 'pending', 'deactivated');

-- CreateEnum
CREATE TYPE "role_scope" AS ENUM ('platform', 'store');

-- CreateEnum
CREATE TYPE "oauth_provider" AS ENUM ('google', 'facebook');

-- CreateEnum
CREATE TYPE "session_surface" AS ENUM ('storefront', 'seller_hub', 'admin');

-- CreateEnum
CREATE TYPE "auth_token_purpose" AS ENUM ('password_reset', 'email_verify', 'vendor_invite', 'email_change');

-- CreateEnum
CREATE TYPE "notification_channel" AS ENUM ('email', 'in_app', 'sms', 'push');

-- CreateEnum
CREATE TYPE "account_request_type" AS ENUM ('data_export', 'account_deletion');

-- CreateEnum
CREATE TYPE "account_request_status" AS ENUM ('requested', 'processing', 'completed', 'rejected');

-- CreateEnum
CREATE TYPE "file_purpose" AS ENUM ('avatar', 'store_logo', 'store_cover', 'tin_certificate', 'product_thumbnail', 'product_image', 'product_meta_image', 'product_deliverable', 'product_preview', 'variant_image', 'review_attachment', 'message_attachment', 'ticket_attachment', 'invoice', 'export', 'banner');

-- CreateEnum
CREATE TYPE "file_visibility" AS ENUM ('public', 'private');

-- CreateEnum
CREATE TYPE "file_scan_status" AS ENUM ('pending', 'clean', 'infected');

-- CreateEnum
CREATE TYPE "store_status" AS ENUM ('pending', 'active', 'suspended', 'rejected');

-- CreateEnum
CREATE TYPE "payout_schedule" AS ENUM ('automatic_weekly', 'manual');

-- CreateEnum
CREATE TYPE "product_type" AS ENUM ('physical', 'digital');

-- CreateEnum
CREATE TYPE "product_unit" AS ENUM ('pc', 'set', 'pair', 'kg', 'g', 'm');

-- CreateEnum
CREATE TYPE "delivery_type" AS ENUM ('ready', 'after_sale');

-- CreateEnum
CREATE TYPE "discount_type" AS ENUM ('flat', 'percent');

-- CreateEnum
CREATE TYPE "approval_status" AS ENUM ('draft', 'pending', 'approved', 'denied');

-- CreateEnum
CREATE TYPE "locale" AS ENUM ('en', 'ar', 'bn', 'hi');

-- CreateEnum
CREATE TYPE "max_image_preview" AS ENUM ('large', 'standard', 'none');

-- CreateEnum
CREATE TYPE "product_file_kind" AS ENUM ('deliverable', 'preview');

-- CreateEnum
CREATE TYPE "approval_request_type" AS ENUM ('new', 'update');

-- CreateEnum
CREATE TYPE "approval_request_status" AS ENUM ('pending', 'approved', 'denied', 'withdrawn');

-- CreateEnum
CREATE TYPE "deny_reason" AS ENUM ('policy', 'images', 'description', 'pricing', 'category', 'other');

-- CreateEnum
CREATE TYPE "stock_movement_reason" AS ENUM ('manual_set', 'order_placed', 'order_cancelled', 'return_restock', 'adjustment');

-- CreateEnum
CREATE TYPE "banner_placement" AS ENUM ('hero', 'promo_tile', 'seller_spotlight');

-- CreateEnum
CREATE TYPE "address_type" AS ENUM ('home', 'office', 'other');

-- CreateEnum
CREATE TYPE "cart_status" AS ENUM ('active', 'converted', 'abandoned', 'merged');

-- CreateEnum
CREATE TYPE "payment_method" AS ENUM ('card', 'wallet', 'stripe_link', 'cod');

-- CreateEnum
CREATE TYPE "payment_status" AS ENUM ('pending', 'authorized', 'paid', 'partially_refunded', 'refunded', 'failed', 'cod_pending');

-- CreateEnum
CREATE TYPE "order_address_kind" AS ENUM ('shipping', 'billing');

-- CreateEnum
CREATE TYPE "sub_order_status" AS ENUM ('pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'delivery_failed', 'cancelled', 'returned');

-- CreateEnum
CREATE TYPE "settlement_status" AS ENUM ('due', 'in_progress', 'settled', 'on_hold');

-- CreateEnum
CREATE TYPE "order_item_status" AS ENUM ('active', 'cancelled', 'returned');

-- CreateEnum
CREATE TYPE "shipment_status" AS ENUM ('label_created', 'in_transit', 'out_for_delivery', 'delivered', 'exception', 'returned');

-- CreateEnum
CREATE TYPE "shipment_event_source" AS ENUM ('carrier_webhook', 'seller', 'system');

-- CreateEnum
CREATE TYPE "partner_status" AS ENUM ('active', 'inactive');

-- CreateEnum
CREATE TYPE "return_status" AS ENUM ('requested', 'approved', 'rejected', 'received', 'refunded');

-- CreateEnum
CREATE TYPE "payment_provider" AS ENUM ('stripe', 'cod');

-- CreateEnum
CREATE TYPE "payment_method_kind" AS ENUM ('card', 'apple_pay', 'google_pay', 'stripe_link', 'cod');

-- CreateEnum
CREATE TYPE "payment_intent_status" AS ENUM ('requires_action', 'processing', 'authorized', 'succeeded', 'failed', 'canceled');

-- CreateEnum
CREATE TYPE "refund_status" AS ENUM ('pending', 'succeeded', 'failed');

-- CreateEnum
CREATE TYPE "cost_bearer" AS ENUM ('seller', 'platform');

-- CreateEnum
CREATE TYPE "ledger_account" AS ENUM ('store', 'platform');

-- CreateEnum
CREATE TYPE "ledger_entry_type" AS ENUM ('sale', 'shipping_income', 'tax_collected', 'commission', 'product_discount', 'coupon_expense', 'refund', 'delivery_incentive', 'payout', 'adjustment');

-- CreateEnum
CREATE TYPE "ledger_status" AS ENUM ('pending', 'on_hold', 'available', 'paid_out', 'reversed');

-- CreateEnum
CREATE TYPE "payout_trigger" AS ENUM ('automatic', 'manual_withdraw');

-- CreateEnum
CREATE TYPE "payout_status" AS ENUM ('pending', 'in_transit', 'paid', 'failed', 'canceled');

-- CreateEnum
CREATE TYPE "coupon_type" AS ENUM ('discount_on_purchase', 'free_delivery', 'first_order');

-- CreateEnum
CREATE TYPE "coupon_discount_type" AS ENUM ('amount', 'percentage');

-- CreateEnum
CREATE TYPE "reply_author_type" AS ENUM ('seller', 'admin');

-- CreateEnum
CREATE TYPE "conversation_channel" AS ENUM ('assist', 'seller', 'order_updates');

-- CreateEnum
CREATE TYPE "conversation_status" AS ENUM ('open', 'handed_off', 'closed');

-- CreateEnum
CREATE TYPE "message_sender_type" AS ENUM ('customer', 'assistant_ai', 'seller', 'staff', 'system');

-- CreateEnum
CREATE TYPE "ticket_type" AS ENUM ('website', 'order_delivery', 'refund_return', 'payment_checkout', 'seller_complaint', 'account_security');

-- CreateEnum
CREATE TYPE "ticket_priority" AS ENUM ('low', 'medium', 'high', 'urgent');

-- CreateEnum
CREATE TYPE "ticket_status" AS ENUM ('open', 'in_progress', 'awaiting_customer', 'resolved', 'closed');

-- CreateEnum
CREATE TYPE "ticket_author_type" AS ENUM ('customer', 'staff', 'system');

-- CreateEnum
CREATE TYPE "ai_feature" AS ENUM ('product_listing', 'review_reply', 'support_assist');
