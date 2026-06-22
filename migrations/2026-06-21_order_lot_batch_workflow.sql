-- Order inward DC, lot used tracking, batch machine + delivery challan

ALTER TABLE "order" ADD COLUMN IF NOT EXISTS inward_dc_number VARCHAR(128);
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS inward_weight NUMERIC;

ALTER TABLE lot ADD COLUMN IF NOT EXISTS used_lot NUMERIC NOT NULL DEFAULT 0;

ALTER TABLE batch ADD COLUMN IF NOT EXISTS machine_master_id INTEGER REFERENCES machine_master(machine_master_id) ON DELETE SET NULL;
ALTER TABLE batch ADD COLUMN IF NOT EXISTS delivery_challan_no VARCHAR(128);
ALTER TABLE batch ADD COLUMN IF NOT EXISTS order_id INTEGER REFERENCES "order"(id) ON DELETE SET NULL;
ALTER TABLE batch ADD COLUMN IF NOT EXISTS enquiry_id INTEGER;
ALTER TABLE batch ADD COLUMN IF NOT EXISTS lot_id INTEGER REFERENCES lot(id) ON DELETE SET NULL;
ALTER TABLE batch ADD COLUMN IF NOT EXISTS inward_dc_number VARCHAR(128);

CREATE INDEX IF NOT EXISTS idx_batch_enquiry_item ON batch (enquiry_item_id);
CREATE INDEX IF NOT EXISTS idx_batch_delivery_challan ON batch (delivery_challan_no);
