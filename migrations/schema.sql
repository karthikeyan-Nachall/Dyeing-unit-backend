-- ============================================================
--  Dyeing Rate Calculator – PostgreSQL Schema
--  Database: rateCalculatorsf
-- ============================================================

-- 1. Customer Master
CREATE TABLE IF NOT EXISTS customer_master (
    customer_id   SERIAL PRIMARY KEY,
    customer_name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255),
    phone          VARCHAR(50),
    email          VARCHAR(255),
    address        TEXT,
    is_active      BOOLEAN DEFAULT TRUE
);

-- 2. Brand Master (chemical_master / dye_master FK → brand_master)
CREATE TABLE IF NOT EXISTS brand_master (
    brand_id    SERIAL PRIMARY KEY,
    brand_name  VARCHAR(255) NOT NULL,
    brand_code  VARCHAR(100),
    is_active   BOOLEAN DEFAULT TRUE
);

-- 3. Chemical Master
CREATE TABLE IF NOT EXISTS chemical_master (
    chemical_id   SERIAL PRIMARY KEY,
    chemical_name VARCHAR(255) NOT NULL,
    chemical_code VARCHAR(100),
    base_rate     NUMERIC(12, 4) NOT NULL,
    unit          VARCHAR(50),
    supplier      VARCHAR(255),
    is_active     BOOLEAN DEFAULT TRUE,
    brand_id      INTEGER REFERENCES brand_master(brand_id)
);

-- 4. Dye Master
CREATE TABLE IF NOT EXISTS dye_master (
    dye_id    SERIAL PRIMARY KEY,
    dye_name  VARCHAR(255) NOT NULL,
    dye_code  VARCHAR(100),
    base_rate NUMERIC(12, 4) NOT NULL,
    color_type VARCHAR(100),
    supplier  VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    brand_id  INTEGER REFERENCES brand_master(brand_id)
);

-- Legacy DBs: add brand_id if tables were created from an older schema.sql
ALTER TABLE chemical_master ADD COLUMN IF NOT EXISTS brand_id INTEGER REFERENCES brand_master(brand_id);
ALTER TABLE dye_master ADD COLUMN IF NOT EXISTS brand_id INTEGER REFERENCES brand_master(brand_id);

-- 5. Color Master
CREATE TABLE IF NOT EXISTS color_master (
    color_master_id SERIAL PRIMARY KEY,
    color_name      VARCHAR(255) NOT NULL,
    color_code      VARCHAR(50),
    color_category  VARCHAR(100),
    is_active       BOOLEAN DEFAULT TRUE
);

-- 6. Lab Master  (FK → color_master)
CREATE TABLE IF NOT EXISTS lab_master (
    lab_master_id   SERIAL PRIMARY KEY,
    lab_name        VARCHAR(255) NOT NULL,
    lab_code        VARCHAR(100),
    description     TEXT,
    is_active       BOOLEAN DEFAULT TRUE,
    color_master_id INTEGER REFERENCES color_master(color_master_id)
);

-- 7. Orders ("order" is quoted — reserved word in SQL; matches LoopBack public.order)
CREATE TABLE IF NOT EXISTS public."order" (
    id                 SERIAL PRIMARY KEY,
    customer_id        INTEGER NOT NULL REFERENCES customer_master(customer_id),
    order_no           VARCHAR(100) NOT NULL,
    lab_master_id      INTEGER NOT NULL REFERENCES lab_master(lab_master_id),
    color_master_ids   JSONB DEFAULT '[]'::jsonb,
    cust_dc_no         VARCHAR(100),
    fabric_type        VARCHAR(100),
    quantity           NUMERIC,
    weight             NUMERIC,
    status             VARCHAR(50) DEFAULT 'CREATED',
    created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE public."order" ADD COLUMN IF NOT EXISTS color_master_ids JSONB DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_order_customer ON public."order"(customer_id);
CREATE INDEX IF NOT EXISTS idx_order_lab ON public."order"(lab_master_id);
CREATE INDEX IF NOT EXISTS idx_order_no ON public."order"(order_no);

-- 8. Process Stage Master  (FK → lab_master)
CREATE TABLE IF NOT EXISTS process_stage_master (
    stage_id       SERIAL PRIMARY KEY,
    lab_master_id  INTEGER NOT NULL REFERENCES lab_master(lab_master_id),
    stage_name     VARCHAR(255) NOT NULL,
    stage_order    INTEGER NOT NULL,
    description    TEXT
);

-- 9. Chemical Usage  (matches ChemicalUsage model: stage + lab + optional chemical/dye)
CREATE TABLE IF NOT EXISTS chemical_usage (
    usage_id      SERIAL PRIMARY KEY,
    stage_id      INTEGER NOT NULL REFERENCES process_stage_master(stage_id),
    lab_master_id INTEGER NOT NULL REFERENCES lab_master(lab_master_id),
    chemical_id   INTEGER REFERENCES chemical_master(chemical_id),
    dye_id        INTEGER REFERENCES dye_master(dye_id),
    percentage    NUMERIC(10, 4) NOT NULL,
    quantity      NUMERIC,
    remarks       TEXT,
    CONSTRAINT chk_chemical_or_dye CHECK (
        chemical_id IS NOT NULL OR dye_id IS NOT NULL
    )
);

-- Legacy: add columns if table predates LoopBack model
ALTER TABLE chemical_usage ADD COLUMN IF NOT EXISTS lab_master_id INTEGER REFERENCES lab_master(lab_master_id);
ALTER TABLE chemical_usage ADD COLUMN IF NOT EXISTS quantity NUMERIC;
UPDATE chemical_usage cu
SET lab_master_id = psm.lab_master_id
FROM process_stage_master psm
WHERE cu.stage_id = psm.stage_id
  AND cu.lab_master_id IS NULL;
ALTER TABLE chemical_usage ALTER COLUMN lab_master_id SET NOT NULL;

-- ============================================================
--  Indexes for performance
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_lab_master_color ON lab_master(color_master_id);
CREATE INDEX IF NOT EXISTS idx_process_stage_lab ON process_stage_master(lab_master_id, stage_order);
CREATE INDEX IF NOT EXISTS idx_chemical_usage_stage ON chemical_usage(stage_id);
CREATE INDEX IF NOT EXISTS idx_chemical_usage_lab ON chemical_usage(lab_master_id);
CREATE INDEX IF NOT EXISTS idx_color_master_name ON color_master(LOWER(color_name));
CREATE INDEX IF NOT EXISTS idx_chemical_master_brand ON chemical_master(brand_id);
CREATE INDEX IF NOT EXISTS idx_dye_master_brand ON dye_master(brand_id);
CREATE INDEX IF NOT EXISTS idx_brand_master_name ON brand_master(LOWER(brand_name));

-- ============================================================
--  Dyeing Unit Module Migrations
-- ============================================================

-- Create trigger function to update updated_at timestamp if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create dyeing_entries table
CREATE TABLE IF NOT EXISTS dyeing_entries (
    id SERIAL PRIMARY KEY,
    entry_date DATE NOT NULL,
    machine VARCHAR(100) NOT NULL,
    color VARCHAR(100) NOT NULL,
    customer VARCHAR(200) NOT NULL,
    dc_no VARCHAR(100) NOT NULL,
    weight VARCHAR(50) NOT NULL,
    loading_time TIME NOT NULL,
    unloading_time TIME NOT NULL,
    total_hours VARCHAR(20) NOT NULL,
    process VARCHAR(150) NOT NULL,
    remarks TEXT,
    lab_number VARCHAR(100),
    editable BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_dyeing_entries_date ON dyeing_entries(entry_date DESC);
CREATE INDEX IF NOT EXISTS idx_dyeing_entries_machine ON dyeing_entries(machine);
CREATE INDEX IF NOT EXISTS idx_dyeing_entries_customer ON dyeing_entries(customer);
CREATE INDEX IF NOT EXISTS idx_dyeing_entries_lab_number ON dyeing_entries(lab_number);

DROP TRIGGER IF EXISTS update_dyeing_entries_updated_at ON dyeing_entries;
CREATE TRIGGER update_dyeing_entries_updated_at BEFORE UPDATE
    ON dyeing_entries FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create config_options table
CREATE TABLE IF NOT EXISTS config_options (
    id SERIAL PRIMARY KEY,
    config_type VARCHAR(50) NOT NULL,
    option_value VARCHAR(200) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(config_type, option_value)
);

CREATE INDEX IF NOT EXISTS idx_config_type ON config_options(config_type, is_active);
CREATE INDEX IF NOT EXISTS idx_config_display_order ON config_options(config_type, display_order);

DROP TRIGGER IF EXISTS update_config_options_updated_at ON config_options;
CREATE TRIGGER update_config_options_updated_at BEFORE UPDATE
    ON config_options FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create user_management table
CREATE TABLE IF NOT EXISTS user_management (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255),
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'data_entry',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT valid_role CHECK (role IN ('admin', 'data_entry'))
);

CREATE INDEX IF NOT EXISTS idx_user_management_username ON user_management(username);
CREATE INDEX IF NOT EXISTS idx_user_management_role ON user_management(role);
CREATE INDEX IF NOT EXISTS idx_user_management_is_active ON user_management(is_active);

DROP TRIGGER IF EXISTS update_user_management_updated_at ON user_management;
CREATE TRIGGER update_user_management_updated_at BEFORE UPDATE
    ON user_management FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Insert default admin user if not exists (password: admin123)
INSERT INTO user_management (username, email, password, role, is_active)
VALUES (
    'admin',
    'admin@dyeingunit.com',
    '$2b$10$kgB2Y5iLyKyXSVN6a8D97.Im12DdbzmLJYWQk6RI8umunqJ7DP4/m',
    'admin',
    true
)
ON CONFLICT (username) DO NOTHING;
