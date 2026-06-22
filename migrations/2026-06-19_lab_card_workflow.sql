-- Lab card workflow: new statuses, selection lock, quotation integration

-- Migrate legacy statuses to new workflow values
UPDATE lab_card SET status = 'Under Review' WHERE status = 'Pending Approval';
UPDATE lab_card SET status = 'Selected' WHERE status IN ('Approved', 'PDF Generated');
UPDATE lab_card SET status = 'Rejected' WHERE status = 'Superseded';

ALTER TABLE lab_card ADD COLUMN IF NOT EXISTS selected_at TIMESTAMP;
ALTER TABLE lab_card ADD COLUMN IF NOT EXISTS selected_by VARCHAR(64);

UPDATE lab_card
SET selected_at = approval_date,
    selected_by = approved_by
WHERE status = 'Selected'
  AND selected_at IS NULL
  AND approval_date IS NOT NULL;

ALTER TABLE enquiry_item
  ADD COLUMN IF NOT EXISTS selected_lab_card_id INTEGER REFERENCES lab_card(id) ON DELETE SET NULL;

UPDATE enquiry_item ei
SET selected_lab_card_id = lc.id
FROM lab_card lc
WHERE lc.enquiry_item_id = ei.id
  AND lc.status = 'Selected'
  AND ei.selected_lab_card_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_enquiry_item_selected_lab_card
  ON enquiry_item(selected_lab_card_id);

ALTER TABLE "order" ADD COLUMN IF NOT EXISTS purchase_order_number VARCHAR(128);
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS lab_card_id INTEGER REFERENCES lab_card(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_order_lab_card ON "order"(lab_card_id);
