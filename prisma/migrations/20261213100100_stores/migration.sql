-- CreateTable
CREATE TABLE "stores" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "slug" CITEXT NOT NULL,
    "tagline" VARCHAR(160),
    "description" TEXT,
    "primary_category_id" UUID,
    "address_line" VARCHAR(100) NOT NULL,
    "city" VARCHAR(80),
    "region" VARCHAR(80),
    "postal_code" VARCHAR(20),
    "country_iso2" CHAR(2) NOT NULL,
    "contact_email" CITEXT,
    "contact_phone" VARCHAR(24),
    "logo_file_id" UUID,
    "cover_file_id" UUID,
    "is_in_house" BOOLEAN NOT NULL DEFAULT false,
    "status" "store_status" NOT NULL DEFAULT 'pending',
    "is_on_vacation" BOOLEAN NOT NULL DEFAULT false,
    "handling_days" SMALLINT NOT NULL DEFAULT 1,
    "commission_rate" DECIMAL(5,2),
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "approved_by" UUID,
    "approved_at" TIMESTAMPTZ(6),
    "terms_accepted_at" TIMESTAMPTZ(6),
    "rating_avg" DECIMAL(3,2) NOT NULL DEFAULT 0,
    "rating_count" INTEGER NOT NULL DEFAULT 0,
    "product_count" INTEGER NOT NULL DEFAULT 0,
    "order_count" INTEGER NOT NULL DEFAULT 0,
    "follower_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(6),
    "created_by" UUID,
    "updated_by" UUID,

    CONSTRAINT "stores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "store_tax_profiles" (
    "store_id" UUID NOT NULL,
    "tin_encrypted" BYTEA,
    "tin_last4" CHAR(4),
    "tin_expiry_date" DATE,
    "certificate_file_id" UUID,
    "verified_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "store_tax_profiles_pkey" PRIMARY KEY ("store_id")
);

-- CreateTable
CREATE TABLE "store_payout_accounts" (
    "store_id" UUID NOT NULL,
    "stripe_account_id" VARCHAR(64) NOT NULL,
    "charges_enabled" BOOLEAN NOT NULL,
    "payouts_enabled" BOOLEAN NOT NULL,
    "details_submitted" BOOLEAN NOT NULL,
    "bank_last4" CHAR(4),
    "payout_schedule" "payout_schedule" NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "store_payout_accounts_pkey" PRIMARY KEY ("store_id")
);

-- CreateTable
CREATE TABLE "store_followers" (
    "store_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "store_followers_pkey" PRIMARY KEY ("store_id","user_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "stores_slug_key" ON "stores"("slug");

-- CreateIndex
CREATE INDEX "stores_owner_user_id_idx" ON "stores"("owner_user_id");

-- CreateIndex
CREATE INDEX "stores_primary_category_id_idx" ON "stores"("primary_category_id");

-- CreateIndex
CREATE INDEX "stores_country_iso2_idx" ON "stores"("country_iso2");

-- CreateIndex
CREATE INDEX "stores_logo_file_id_idx" ON "stores"("logo_file_id");

-- CreateIndex
CREATE INDEX "stores_cover_file_id_idx" ON "stores"("cover_file_id");

-- CreateIndex
CREATE INDEX "stores_approved_by_idx" ON "stores"("approved_by");

-- CreateIndex
CREATE INDEX "stores_created_by_idx" ON "stores"("created_by");

-- CreateIndex
CREATE INDEX "stores_updated_by_idx" ON "stores"("updated_by");

-- CreateIndex
CREATE INDEX "stores_status_created_at_idx" ON "stores"("status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "stores_rating_avg_idx" ON "stores"("rating_avg" DESC);

-- CreateIndex
CREATE INDEX "store_tax_profiles_certificate_file_id_idx" ON "store_tax_profiles"("certificate_file_id");

-- CreateIndex
CREATE UNIQUE INDEX "store_payout_accounts_stripe_account_id_key" ON "store_payout_accounts"("stripe_account_id");

-- CreateIndex
CREATE INDEX "store_followers_user_id_idx" ON "store_followers"("user_id");

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stores" ADD CONSTRAINT "stores_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stores" ADD CONSTRAINT "stores_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stores" ADD CONSTRAINT "stores_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stores" ADD CONSTRAINT "stores_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stores" ADD CONSTRAINT "stores_country_iso2_fkey" FOREIGN KEY ("country_iso2") REFERENCES "countries"("iso2") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stores" ADD CONSTRAINT "stores_logo_file_id_fkey" FOREIGN KEY ("logo_file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stores" ADD CONSTRAINT "stores_cover_file_id_fkey" FOREIGN KEY ("cover_file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "store_tax_profiles" ADD CONSTRAINT "store_tax_profiles_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "store_tax_profiles" ADD CONSTRAINT "store_tax_profiles_certificate_file_id_fkey" FOREIGN KEY ("certificate_file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "store_payout_accounts" ADD CONSTRAINT "store_payout_accounts_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "store_followers" ADD CONSTRAINT "store_followers_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "store_followers" ADD CONSTRAINT "store_followers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

