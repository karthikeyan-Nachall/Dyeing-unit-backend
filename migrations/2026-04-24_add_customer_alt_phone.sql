-- Migration: Add alt_phone column to customer_master table
ALTER TABLE customer_master 
ADD COLUMN IF NOT EXISTS alt_phone VARCHAR(50);
