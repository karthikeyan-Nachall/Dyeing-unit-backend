-- 007_replace_lab_with_mlr.sql

-- 1. Create MLR Master table
CREATE TABLE IF NOT EXISTS mlr_master (
    id SERIAL PRIMARY KEY,
    mlr_code VARCHAR(100) UNIQUE NOT NULL,
    mlr_name VARCHAR(255) NOT NULL,
    color_master_id INTEGER NOT NULL REFERENCES color_master(color_master_id),
    version INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mlr_master_color ON mlr_master(color_master_id);
CREATE INDEX IF NOT EXISTS idx_mlr_master_code ON mlr_master(mlr_code);

-- Add update trigger for mlr_master
DROP TRIGGER IF EXISTS update_mlr_master_updated_at ON mlr_master;
CREATE TRIGGER update_mlr_master_updated_at BEFORE UPDATE
    ON mlr_master FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 2. Modify Order table
-- Drop foreign key constraint to lab_master
ALTER TABLE public."order" DROP CONSTRAINT IF EXISTS order_lab_master_id_fkey;
-- Remove lab_master_id
ALTER TABLE public."order" DROP COLUMN IF EXISTS lab_master_id;
-- Add new columns
ALTER TABLE public."order" ADD COLUMN IF NOT EXISTS mlr_id INTEGER REFERENCES mlr_master(id);
ALTER TABLE public."order" ADD COLUMN IF NOT EXISTS order_type VARCHAR(50) DEFAULT 'ORDER';
-- status column already exists, just checking default 'PENDING' mapping. Originally it was 'CREATED'. We will leave data intact.

-- Create index for mmr_id
CREATE INDEX IF NOT EXISTS idx_order_mlr ON public."order"(mlr_id);

-- 3. Modify process_stage_master table
ALTER TABLE process_stage_master DROP CONSTRAINT IF EXISTS process_stage_master_lab_master_id_fkey;
ALTER TABLE process_stage_master DROP COLUMN IF EXISTS lab_master_id;
ALTER TABLE process_stage_master ADD COLUMN IF NOT EXISTS mlr_id INTEGER REFERENCES mlr_master(id);

CREATE INDEX IF NOT EXISTS idx_process_stage_mlr ON process_stage_master(mlr_id);

-- 4. Modify chemical_usage table
ALTER TABLE chemical_usage DROP CONSTRAINT IF EXISTS chemical_usage_lab_master_id_fkey;
ALTER TABLE chemical_usage DROP COLUMN IF EXISTS lab_master_id;
ALTER TABLE chemical_usage ADD COLUMN IF NOT EXISTS mlr_id INTEGER REFERENCES mlr_master(id);

CREATE INDEX IF NOT EXISTS idx_chemical_usage_mlr ON chemical_usage(mlr_id);

-- 5. Drop lab_master table
-- By using CASCADE, it would drop dependent views/indexes, but we manually dropped FKs above.
DROP TABLE IF EXISTS lab_master CASCADE;
