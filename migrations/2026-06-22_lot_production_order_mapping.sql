-- Link lots to production orders; optional until mapped from enquiry-only lot

ALTER TABLE lot ADD COLUMN IF NOT EXISTS production_order_id INTEGER REFERENCES "order"(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_lot_production_order_id ON lot (production_order_id);
