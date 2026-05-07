-- Migration to add finish_route_ids to enquiry_item
ALTER TABLE enquiry_item ADD COLUMN IF NOT EXISTS finish_route_ids TEXT;
