-- Machine master + support auto order conversion from approved quotations

CREATE TABLE IF NOT EXISTS machine_master (
  machine_master_id SERIAL PRIMARY KEY,
  machine_code VARCHAR(50) NOT NULL UNIQUE,
  machine_name VARCHAR(255) NOT NULL,
  min_capacity NUMERIC,
  max_capacity NUMERIC,
  fabric_type VARCHAR(255),
  handled_by INTEGER REFERENCES user_management(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_machine_master_code ON machine_master (machine_code);
CREATE INDEX IF NOT EXISTS idx_order_enquiry_item ON "order" (enquiry_item_id) WHERE enquiry_item_id IS NOT NULL;
