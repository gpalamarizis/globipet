-- Marketplace: στοιχεία εμπόρων, αποστολές ανά έμπορο, αποδόσεις.
-- Μόνο νέοι πίνακες — καμία αλλαγή σε υπάρχοντες. IF NOT EXISTS: ασφαλές αν ξανατρέξει.

-- CreateTable
CREATE TABLE IF NOT EXISTS "merchant_profiles" (
    "id" TEXT NOT NULL,
    "provider_email" TEXT NOT NULL,
    "entity_type" VARCHAR(20) NOT NULL DEFAULT 'company',
    "legal_name" VARCHAR(200) NOT NULL,
    "trade_name" VARCHAR(200),
    "vat_number" TEXT NOT NULL,
    "tax_office" VARCHAR(100),
    "gemi_number" VARCHAR(30),
    "legal_rep_name" VARCHAR(200),
    "address_street" VARCHAR(200) NOT NULL,
    "address_city" VARCHAR(100) NOT NULL,
    "address_postal" VARCHAR(20) NOT NULL,
    "address_country" VARCHAR(2) NOT NULL DEFAULT 'GR',
    "support_email" VARCHAR(255) NOT NULL,
    "support_phone" VARCHAR(40),
    "iban" TEXT NOT NULL,
    "account_holder" VARCHAR(200) NOT NULL,
    "agreement_version" VARCHAR(20),
    "agreement_accepted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "merchant_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "order_shipments" (
    "id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "provider_email" TEXT NOT NULL,
    "items" JSONB NOT NULL,
    "subtotal" DOUBLE PRECISION NOT NULL,
    "shipping_cost" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "platform_fee" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "provider_payout" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "carrier" VARCHAR(40),
    "tracking_number" VARCHAR(80),
    "shipped_at" TIMESTAMP(3),
    "delivered_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "order_shipments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "payouts" (
    "id" TEXT NOT NULL,
    "provider_email" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "item_count" INTEGER NOT NULL,
    "reference" VARCHAR(120) NOT NULL,
    "notes" TEXT,
    "paid_at" TIMESTAMP(3) NOT NULL,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "payout_items" (
    "id" TEXT NOT NULL,
    "payout_id" TEXT NOT NULL,
    "source_type" VARCHAR(20) NOT NULL,
    "source_id" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "payout_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "merchant_profiles_provider_email_key" ON "merchant_profiles"("provider_email");
CREATE INDEX IF NOT EXISTS "order_shipments_provider_email_status_idx" ON "order_shipments"("provider_email", "status");
CREATE UNIQUE INDEX IF NOT EXISTS "order_shipments_order_id_provider_email_key" ON "order_shipments"("order_id", "provider_email");
CREATE INDEX IF NOT EXISTS "payouts_provider_email_paid_at_idx" ON "payouts"("provider_email", "paid_at");
CREATE INDEX IF NOT EXISTS "payout_items_payout_id_idx" ON "payout_items"("payout_id");
CREATE UNIQUE INDEX IF NOT EXISTS "payout_items_source_type_source_id_key" ON "payout_items"("source_type", "source_id");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "payout_items" ADD CONSTRAINT "payout_items_payout_id_fkey"
    FOREIGN KEY ("payout_id") REFERENCES "payouts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
