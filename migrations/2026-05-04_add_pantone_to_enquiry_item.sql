-- Migration to add pantone_code to enquiry_item
ALTER TABLE enquiry_item ADD COLUMN IF NOT EXISTS pantone_code VARCHAR(50);
