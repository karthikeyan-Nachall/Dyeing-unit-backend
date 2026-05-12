-- Migration: Create Lot Management Table
-- Created: 2026-05-09

CREATE TABLE IF NOT EXISTS lot (
    id SERIAL PRIMARY KEY,
    enquiry_id INTEGER REFERENCES enquiry(id),
    enquiry_item_id INTEGER REFERENCES enquiry_item(id),
    customer_id INTEGER REFERENCES customer_master(customer_id),
    quotation_id INTEGER REFERENCES "order"(id),
    mlr_id INTEGER REFERENCES mlr_master(id),
    lot_status VARCHAR(50) NOT NULL, -- 'Lot In', 'Lot Out'
    lot_from VARCHAR(50) NOT NULL, -- 'Knitting', 'Spinning', 'Direct'
    remarks VARCHAR(255), -- 'Lot Received With Quotation', etc.
    inward_dc_number VARCHAR(100),
    inward_weight DECIMAL(10, 2),
    handled_by VARCHAR(255),
    assigned_to INTEGER REFERENCES user_management(id),
    created_by INTEGER REFERENCES user_management(id),
    updated_by INTEGER REFERENCES user_management(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Ensure columns exist if table was partially created
ALTER TABLE lot ADD COLUMN IF NOT EXISTS handled_by VARCHAR(255);
ALTER TABLE lot ADD COLUMN IF NOT EXISTS inward_dc_number VARCHAR(100);
ALTER TABLE lot ADD COLUMN IF NOT EXISTS inward_weight DECIMAL(10, 2);

-- Indexing for performance
CREATE INDEX IF NOT EXISTS idx_lot_enquiry_id ON lot(enquiry_id);
CREATE INDEX IF NOT EXISTS idx_lot_customer_id ON lot(customer_id);
CREATE INDEX IF NOT EXISTS idx_lot_status ON lot(lot_status);
CREATE INDEX IF NOT EXISTS idx_lot_dc_number ON lot(inward_dc_number);
