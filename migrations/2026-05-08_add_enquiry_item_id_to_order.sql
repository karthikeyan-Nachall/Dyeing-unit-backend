ALTER TABLE "order" ADD COLUMN IF NOT EXISTS "enquiry_item_id" INTEGER;

CREATE INDEX IF NOT EXISTS idx_order_quotation_enquiry_item ON "order"(enquiry_item_id)
  WHERE order_type = 'QUOTATION';
