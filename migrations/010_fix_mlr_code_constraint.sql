-- 010_fix_mlr_code_constraint.sql
-- This migration updates the unique constraint on mlr_master table
-- to allow the same RC number (e.g., RC10001) for different colors.

-- 1. Drop existing global unique constraint on mlr_code
ALTER TABLE mlr_master DROP CONSTRAINT IF EXISTS mlr_master_mlr_code_key;

-- 2. Add composite unique constraint (color_master_id + mlr_code)
-- This ensures RC numbers are unique per color, but can be reused across different colors.
ALTER TABLE mlr_master ADD CONSTRAINT unique_mlr_code_per_color UNIQUE (color_master_id, mlr_code);
