CREATE TABLE IF NOT EXISTS batch (
    id SERIAL PRIMARY KEY,
    batch_id VARCHAR(50) UNIQUE NOT NULL,
    enquiry_item_id INTEGER NOT NULL REFERENCES enquiry_item(id) ON DELETE CASCADE,
    quantity DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) DEFAULT 'Pending',
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_batch_enquiry_item_id ON batch(enquiry_item_id);
