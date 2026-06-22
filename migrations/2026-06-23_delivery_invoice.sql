-- Delivery invoice records (generated when all batches on a line are delivered)

CREATE TABLE IF NOT EXISTS delivery_invoice (
    id SERIAL PRIMARY KEY,
    invoice_no VARCHAR(32) UNIQUE NOT NULL,
    enquiry_id INTEGER NOT NULL REFERENCES enquiry(id) ON DELETE CASCADE,
    enquiry_item_id INTEGER NOT NULL REFERENCES enquiry_item(id) ON DELETE CASCADE,
    order_id INTEGER REFERENCES "order"(id) ON DELETE SET NULL,
    lab_card_id INTEGER REFERENCES lab_card(id) ON DELETE SET NULL,
    lab_card_no VARCHAR(32),
    purchase_order_number VARCHAR(128),
    total_amount NUMERIC(12, 2),
    amount_in_words TEXT,
    delivery_challan_numbers TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_delivery_invoice_enquiry_item ON delivery_invoice (enquiry_item_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_delivery_invoice_item_unique ON delivery_invoice (enquiry_item_id);
