-- Migration: Add editable column to dyeing_entries table
-- This column controls whether non-admin users can edit/delete entries
-- Default value is false (entries are locked by default)

-- Add the editable column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'dyeing_entries' 
        AND column_name = 'editable'
    ) THEN
        ALTER TABLE dyeing_entries 
        ADD COLUMN editable BOOLEAN DEFAULT false;
        
        -- Set all existing entries to false (locked)
        UPDATE dyeing_entries SET editable = false WHERE editable IS NULL;
    END IF;
END $$;

