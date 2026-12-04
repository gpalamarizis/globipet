-- Υπαναχώρηση / επιστροφή προϊόντος (marketplace).
-- Μόνο νέος πίνακας — καμία αλλαγή σε υπάρχοντες. IF NOT EXISTS: ασφαλές αν ξανατρέξει.

-- CreateTable
CREATE TABLE IF NOT EXISTS "return_requests" (
    "id" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "shipment_id" TEXT NOT NULL,
    "user_email" TEXT NOT NULL,
    "provider_email" TEXT NOT NULL,
    "reason" VARCHAR(40) NOT NULL,
    "details" TEXT,
    "status" VARCHAR(20) NOT NULL DEFAULT 'requested',
    "merchant_note" TEXT,
    "refund_amount" DOUBLE PRECISION,
    "decided_at" TIMESTAMP(3),
    "refunded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "return_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "return_requests_shipment_id_idx" ON "return_requests"("shipment_id");
CREATE INDEX IF NOT EXISTS "return_requests_provider_email_status_idx" ON "return_requests"("provider_email", "status");
CREATE INDEX IF NOT EXISTS "return_requests_user_email_idx" ON "return_requests"("user_email");

-- Ένα ανοιχτό αίτημα ανά αποστολή (requested/approved).
CREATE UNIQUE INDEX IF NOT EXISTS "return_requests_open_shipment_key" ON "return_requests"("shipment_id") WHERE "status" IN ('requested', 'approved');
