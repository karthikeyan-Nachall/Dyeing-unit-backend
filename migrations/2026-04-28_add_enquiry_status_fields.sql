-- Add status-based tracking fields to the enquiry table
ALTER TABLE enquiry 
ADD COLUMN IF NOT EXISTS reason VARCHAR(255),
ADD COLUMN IF NOT EXISTS follow_up_date TIMESTAMP,
ADD COLUMN IF NOT EXISTS remarks TEXT;
