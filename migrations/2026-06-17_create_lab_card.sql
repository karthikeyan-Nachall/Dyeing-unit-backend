-- Lab Card: multiple trial cards per enquiry line item (ENQ10001-1)
CREATE TABLE IF NOT EXISTS lab_card (
    id                  SERIAL PRIMARY KEY,
    lab_card_no         VARCHAR(32) NOT NULL UNIQUE,
    enquiry_id          INTEGER NOT NULL REFERENCES enquiry(id) ON DELETE RESTRICT,
    enquiry_item_id     INTEGER NOT NULL REFERENCES enquiry_item(id) ON DELETE RESTRICT,
    enquiry_sub_ref     VARCHAR(32) NOT NULL,
    mlr_id              INTEGER REFERENCES mlr_master(id) ON DELETE SET NULL,
    mlr_code            VARCHAR(64),
    customer_name       VARCHAR(255),
    customer_address    TEXT,
    po_no               VARCHAR(128),
    dc_no               VARCHAR(128),
    dc_date             TIMESTAMP,
    fabric              VARCHAR(255),
    color               VARCHAR(255),
    sample_image_url    TEXT,
    observation         TEXT,
    approved_by         VARCHAR(64),
    approval_date       TIMESTAMP,
    signature_image_url TEXT,
    status              VARCHAR(32) NOT NULL DEFAULT 'Draft',
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_lab_card_enquiry ON lab_card(enquiry_id);
CREATE INDEX IF NOT EXISTS idx_lab_card_enquiry_item ON lab_card(enquiry_item_id);
CREATE INDEX IF NOT EXISTS idx_lab_card_status ON lab_card(status);
CREATE INDEX IF NOT EXISTS idx_lab_card_created ON lab_card(created_at DESC);

DROP TRIGGER IF EXISTS update_lab_card_updated_at ON lab_card;
CREATE TRIGGER update_lab_card_updated_at BEFORE UPDATE
    ON lab_card FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
