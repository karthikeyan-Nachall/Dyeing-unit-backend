-- Migration: Add logistics and finishing fields to Enquiry table
-- Created: 2026-05-13

ALTER TABLE enquiry 
ADD COLUMN IF NOT EXISTS finishing_da VARCHAR(255),
ADD COLUMN IF NOT EXISTS finishing_gsm INTEGER,
ADD COLUMN IF NOT EXISTS dc_no VARCHAR(255),
ADD COLUMN IF NOT EXISTS dc_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS expected_delivery_date TIMESTAMP WITH TIME ZONE;
