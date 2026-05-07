-- Migration to update enquiry table and create enquiry_items
-- Adds company details and weight to enquiry
-- Creates enquiry_items for multiple items per enquiry

-- 1. Update enquiry table
ALTER TABLE public.enquiry 
ADD COLUMN IF NOT EXISTS company_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS company_address TEXT,
ADD COLUMN IF NOT EXISTS weight DECIMAL(10, 2);

-- 2. Create enquiry_items table
CREATE TABLE IF NOT EXISTS public.enquiry_item (
    id SERIAL PRIMARY KEY,
    enquiry_id INTEGER NOT NULL REFERENCES public.enquiry(id) ON DELETE CASCADE,
    fabric_id INTEGER REFERENCES public.fabric_master(fabric_id),
    color_id INTEGER REFERENCES public.color_master(color_master_id),
    process_route_id INTEGER REFERENCES public.process_route_master(route_id),
    weight DECIMAL(10, 2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
