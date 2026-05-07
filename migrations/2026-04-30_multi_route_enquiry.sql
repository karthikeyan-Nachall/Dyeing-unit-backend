-- Migration to support multiple process routes per enquiry item
DO $$ 
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='enquiry_item' AND column_name='process_route_id') THEN
    ALTER TABLE enquiry_item RENAME COLUMN process_route_id TO process_route_id_old;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='enquiry_item' AND column_name='process_route_ids') THEN
    ALTER TABLE enquiry_item ADD COLUMN process_route_ids TEXT;
  END IF;
END $$;

-- Migrate existing data (convert single ID to a JSON array string "[ID]")
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='enquiry_item' AND column_name='process_route_id_old') THEN
    UPDATE enquiry_item 
    SET process_route_ids = '[' || process_route_id_old || ']' 
    WHERE process_route_id_old IS NOT NULL;
    
    ALTER TABLE enquiry_item DROP COLUMN process_route_id_old;
  END IF;
END $$;
