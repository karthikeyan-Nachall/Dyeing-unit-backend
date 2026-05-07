-- Add created_by column to enquiry table
ALTER TABLE enquiry ADD COLUMN IF NOT EXISTS created_by VARCHAR(255);

-- Optional: Update existing records to 'System' or similar if needed
UPDATE enquiry SET created_by = 'System' WHERE created_by IS NULL;
