-- Quotation workflow: link orders to enquiry lines, dual rates, routes, versioning
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS enquiry_id INTEGER REFERENCES enquiry(id);
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS quotation_version INTEGER DEFAULT 1;
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS parent_quotation_order_id INTEGER;
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS calculated_rate NUMERIC(16, 4);
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS confirmed_rate NUMERIC(16, 4);
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS process_route_ids JSONB DEFAULT '[]'::jsonb;
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS finish_route_ids JSONB DEFAULT '[]'::jsonb;
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS quotation_updated_by INTEGER;

UPDATE "order"
SET calculated_rate = total_cost
WHERE order_type = 'QUOTATION' AND calculated_rate IS NULL AND total_cost IS NOT NULL;

UPDATE "order"
SET confirmed_rate = COALESCE(confirmed_rate, calculated_rate, total_cost)
WHERE order_type = 'QUOTATION' AND confirmed_rate IS NULL;

UPDATE "order"
SET quotation_version = 1
WHERE order_type = 'QUOTATION' AND quotation_version IS NULL;

ALTER TABLE "order" DROP CONSTRAINT IF EXISTS order_parent_quotation_order_id_fkey;
ALTER TABLE "order"
  ADD CONSTRAINT order_parent_quotation_order_id_fkey
  FOREIGN KEY (parent_quotation_order_id) REFERENCES "order"(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_order_quotation_enquiry_item ON "order"(enquiry_item_id)
  WHERE order_type = 'QUOTATION';

CREATE INDEX IF NOT EXISTS idx_order_quotation_enquiry ON "order"(enquiry_id)
  WHERE order_type = 'QUOTATION';
