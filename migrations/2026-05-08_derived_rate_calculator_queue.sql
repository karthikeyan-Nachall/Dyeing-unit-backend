-- Store lot workflow on enquiry lines; derive rate-calc queue from enquiry status (no separate queue table).

ALTER TABLE enquiry_item
ADD COLUMN IF NOT EXISTS lot_status VARCHAR(50) DEFAULT 'Pending';

-- Touch line updated_at when lot_status or other columns change (reuse global helper if present)
DROP TRIGGER IF EXISTS update_enquiry_item_updated_at ON enquiry_item;
CREATE TRIGGER update_enquiry_item_updated_at
  BEFORE UPDATE ON enquiry_item
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TABLE IF EXISTS rate_calculator_queue CASCADE;
