-- Rate Calculator Queue: one row per enquiry line item when enquiry is forwarded for rate calculation (status = 3)

CREATE TABLE IF NOT EXISTS rate_calculator_queue (
    id SERIAL PRIMARY KEY,
    enquiry_id INTEGER NOT NULL REFERENCES enquiry(id) ON DELETE CASCADE,
    enquiry_item_id INTEGER NOT NULL REFERENCES enquiry_item(id) ON DELETE CASCADE,
    lot_status VARCHAR(50) NOT NULL DEFAULT 'Pending',
    queue_status VARCHAR(50) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT rate_calculator_queue_enquiry_item_unique UNIQUE (enquiry_id, enquiry_item_id)
);

CREATE INDEX IF NOT EXISTS idx_rc_queue_enquiry ON rate_calculator_queue(enquiry_id);
CREATE INDEX IF NOT EXISTS idx_rc_queue_updated ON rate_calculator_queue(updated_at DESC);

DROP TRIGGER IF EXISTS update_rate_calculator_queue_updated_at ON rate_calculator_queue;
CREATE TRIGGER update_rate_calculator_queue_updated_at BEFORE UPDATE
    ON rate_calculator_queue FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
