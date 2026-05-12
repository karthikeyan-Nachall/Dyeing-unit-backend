ALTER TABLE enquiry ADD COLUMN IF NOT EXISTS updated_by VARCHAR(255);
UPDATE enquiry SET updated_by = created_by WHERE updated_by IS NULL;
