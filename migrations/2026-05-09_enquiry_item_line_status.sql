-- Per-line sequence, workflow status, and assignee (single source of truth for line workflow)

ALTER TABLE enquiry_item
  ADD COLUMN IF NOT EXISTS line_no INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS status INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS assigned_to INTEGER REFERENCES user_management(id) ON DELETE SET NULL;

-- Backfill workflow status from header (legacy)
UPDATE enquiry_item ei
SET status = e.status
FROM enquiry e
WHERE ei.enquiry_id = e.id;

-- Stable line numbers within each enquiry
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY enquiry_id ORDER BY id) AS rn
  FROM enquiry_item
)
UPDATE enquiry_item ei
SET line_no = ranked.rn
FROM ranked
WHERE ei.id = ranked.id;

-- Default assignee from enquiry header where missing
UPDATE enquiry_item ei
SET assigned_to = e.assigned_to
FROM enquiry e
WHERE ei.enquiry_id = e.id
  AND ei.assigned_to IS NULL
  AND e.assigned_to IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_enquiry_item_status ON enquiry_item(status);
CREATE INDEX IF NOT EXISTS idx_enquiry_item_enquiry_line ON enquiry_item(enquiry_id, line_no);
