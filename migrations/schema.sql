-- ============================================================
--  Dyeing Rate Calculator – Consolidated PostgreSQL Schema
--  Database: rateCalculatorsf
--  Consolidated on: 2026-04-17
-- ============================================================

-- 1. Create trigger function for automatic updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 2. Customer Master
CREATE TABLE IF NOT EXISTS customer_master (
    customer_id   SERIAL PRIMARY KEY,
    customer_name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255),
    phone          VARCHAR(50),
    email          VARCHAR(255),
    address        TEXT,
    is_active      BOOLEAN DEFAULT TRUE
);

-- 3. Brand Master
CREATE TABLE IF NOT EXISTS brand_master (
    brand_id    SERIAL PRIMARY KEY,
    brand_name  VARCHAR(255) NOT NULL,
    brand_code  VARCHAR(100),
    is_active   BOOLEAN DEFAULT TRUE
);

-- 4. Chemical Master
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

-- 5. Dye Master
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

-- 6. Color Master
CREATE TABLE IF NOT EXISTS color_master (
    color_master_id SERIAL PRIMARY KEY,
    color_name      VARCHAR(255) NOT NULL,
    color_code      VARCHAR(50),
    color_category  VARCHAR(100),
    is_active       BOOLEAN DEFAULT TRUE
);

-- 7. MLR Master (Master Lab Recipe)
CREATE TABLE IF NOT EXISTS mlr_master (
    id SERIAL PRIMARY KEY,
    mlr_code VARCHAR(100) NOT NULL,
    mlr_name VARCHAR(255) NOT NULL,
    color_master_id INTEGER NOT NULL REFERENCES color_master(color_master_id),
    version INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Composite Unique Constraint for mlr_master: Each color has its own sequence
-- Safe multi-step update for constraints and indexes
ALTER TABLE mlr_master DROP CONSTRAINT IF EXISTS mlr_master_mlr_code_key;
ALTER TABLE mlr_master DROP CONSTRAINT IF EXISTS unique_mlr_code_per_color;
DROP INDEX IF EXISTS unique_mlr_code_per_color;
ALTER TABLE mlr_master ADD CONSTRAINT unique_mlr_code_per_color UNIQUE (color_master_id, mlr_code);

CREATE INDEX IF NOT EXISTS idx_mlr_master_color ON mlr_master(color_master_id);
CREATE INDEX IF NOT EXISTS idx_mlr_master_code ON mlr_master(mlr_code);

-- 8. Order Table
CREATE TABLE IF NOT EXISTS public."order" (
    id                 SERIAL PRIMARY KEY,
    customer_id        INTEGER NOT NULL REFERENCES customer_master(customer_id),
    order_no           VARCHAR(100) NOT NULL,
    mlr_id             INTEGER REFERENCES mlr_master(id),
    color_master_ids   JSONB DEFAULT '[]'::jsonb,
    cust_dc_no         VARCHAR(100),
    fabric_type        VARCHAR(100),
    quantity           NUMERIC,
    weight             NUMERIC,
    status             VARCHAR(50) DEFAULT 'PENDING',
    order_type         VARCHAR(50) DEFAULT 'ORDER',
    total_cost         NUMERIC,
    cost_breakdown     JSONB,
    recipe             JSONB,
    created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Automatic updated_at for order
DROP TRIGGER IF EXISTS update_order_updated_at ON public."order";
CREATE TRIGGER update_order_updated_at BEFORE UPDATE
    ON public."order" FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Ensure latest columns exist if table was older
ALTER TABLE public."order" ADD COLUMN IF NOT EXISTS total_cost NUMERIC;
ALTER TABLE public."order" ADD COLUMN IF NOT EXISTS cost_breakdown JSONB;
ALTER TABLE public."order" ADD COLUMN IF NOT EXISTS recipe JSONB;
ALTER TABLE public."order" ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Re-apply trigger to ensure it exists on old tables too
DROP TRIGGER IF EXISTS update_order_updated_at ON public."order";
CREATE TRIGGER update_order_updated_at BEFORE UPDATE
    ON public."order" FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_order_customer ON public."order"(customer_id);
CREATE INDEX IF NOT EXISTS idx_order_mlr ON public."order"(mlr_id);

-- 9. Process Stage Master
CREATE TABLE IF NOT EXISTS process_stage_master (
    stage_id       SERIAL PRIMARY KEY,
    mlr_id         INTEGER NOT NULL REFERENCES mlr_master(id),
    stage_name     VARCHAR(255) NOT NULL,
    stage_order    INTEGER NOT NULL,
    description    TEXT
);

CREATE INDEX IF NOT EXISTS idx_process_stage_mlr ON process_stage_master(mlr_id, stage_order);

-- 10. Chemical Usage
CREATE TABLE IF NOT EXISTS chemical_usage (
    usage_id      SERIAL PRIMARY KEY,
    stage_id      INTEGER NOT NULL REFERENCES process_stage_master(stage_id),
    mlr_id        INTEGER NOT NULL REFERENCES mlr_master(id),
    chemical_id   INTEGER REFERENCES chemical_master(chemical_id),
    dye_id        INTEGER REFERENCES dye_master(dye_id),
    percentage    NUMERIC(10, 4) NOT NULL,
    quantity      NUMERIC,
    remarks       TEXT,
    CONSTRAINT chk_chemical_or_dye CHECK (
        chemical_id IS NOT NULL OR dye_id IS NOT NULL
    )
);

CREATE INDEX IF NOT EXISTS idx_chemical_usage_stage ON chemical_usage(stage_id);
CREATE INDEX IF NOT EXISTS idx_chemical_usage_mlr ON chemical_usage(mlr_id);

-- 11. Dyeing Unit Module: Entries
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

DROP TRIGGER IF EXISTS update_dyeing_entries_updated_at ON dyeing_entries;
CREATE TRIGGER update_dyeing_entries_updated_at BEFORE UPDATE
    ON dyeing_entries FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 12. Dyeing Unit Module: Config Options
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

DROP TRIGGER IF EXISTS update_config_options_updated_at ON config_options;
CREATE TRIGGER update_config_options_updated_at BEFORE UPDATE
    ON config_options FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 13. Dyeing Unit Module: User Management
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

DROP TRIGGER IF EXISTS update_user_management_updated_at ON user_management;
CREATE TRIGGER update_user_management_updated_at BEFORE UPDATE
    ON user_management FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Insert default admin user if not exists (password: admin123)
-- Using admin123 hashed
INSERT INTO user_management (username, email, password, role, is_active)
VALUES ('admin', 'admin@dyeingunit.com', '$2b$10$kgB2Y5iLyKyXSVN6a8D97.Im12DdbzmLJYWQk6RI8umunqJ7DP4/m', 'admin', true)
ON CONFLICT (username) DO NOTHING;

-- 14. Data Transformation: Rename RC to MLR
UPDATE mlr_master SET mlr_code = REPLACE(mlr_code, 'RC', 'MLR') WHERE mlr_code LIKE 'RC%';

-- Cleanup legacy triggers/tables if needed
DROP TABLE IF EXISTS lab_master CASCADE;

-- 15. MLR / Master Recipe History
CREATE TABLE IF NOT EXISTS public.mlr_recipe_history (
    id SERIAL PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES public.customer_master(customer_id) ON DELETE RESTRICT,
    fabric_id INTEGER REFERENCES public.fabric_master(fabric_id) ON DELETE SET NULL,
    color_master_id INTEGER NOT NULL REFERENCES public.color_master(color_master_id) ON DELETE RESTRICT,
    mlr_id INTEGER NOT NULL REFERENCES public.mlr_master(id) ON DELETE RESTRICT,
    company_name VARCHAR(255),
    fabric_name VARCHAR(255),
    color_name VARCHAR(255),
    mlr_code VARCHAR(100),
    mlr_name VARCHAR(255),
    recipe JSONB NOT NULL DEFAULT '[]'::jsonb,
    cost_breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_cost NUMERIC(16, 4),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(255)
);

CREATE INDEX IF NOT EXISTS idx_mlr_recipe_history_customer ON public.mlr_recipe_history(customer_id);
CREATE INDEX IF NOT EXISTS idx_mlr_recipe_history_fabric ON public.mlr_recipe_history(fabric_id);
CREATE INDEX IF NOT EXISTS idx_mlr_recipe_history_color ON public.mlr_recipe_history(color_master_id);
CREATE INDEX IF NOT EXISTS idx_mlr_recipe_history_mlr ON public.mlr_recipe_history(mlr_id);
CREATE INDEX IF NOT EXISTS idx_mlr_recipe_history_created ON public.mlr_recipe_history(created_at DESC);
