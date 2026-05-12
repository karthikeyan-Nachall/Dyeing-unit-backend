-- Migration to create the Enquiry Item Status History table for audit tracking
CREATE TABLE IF NOT EXISTS enquiry_item_status_history (
    id SERIAL PRIMARY KEY,
    enquiry_id INTEGER NOT NULL REFERENCES enquiry(id) ON DELETE CASCADE,
    enquiry_item_id INTEGER NOT NULL REFERENCES enquiry_item(id) ON DELETE CASCADE,
    previous_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,
    changed_by VARCHAR(255),
    changed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    remarks TEXT
);

CREATE INDEX IF NOT EXISTS idx_eish_item ON enquiry_item_status_history(enquiry_item_id);
CREATE INDEX IF NOT EXISTS idx_eish_enquiry ON enquiry_item_status_history(enquiry_id);
CREATE INDEX IF NOT EXISTS idx_eish_at ON enquiry_item_status_history(changed_at DESC);
