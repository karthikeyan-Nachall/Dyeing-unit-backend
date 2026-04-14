-- Add lab_number column to dyeing_entries table
ALTER TABLE dyeing_entries 
ADD COLUMN IF NOT EXISTS lab_number VARCHAR(100);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_dyeing_entries_lab_number ON dyeing_entries(lab_number);

