-- Add missing mlr_name column to mlr_recipe_history table
ALTER TABLE public.mlr_recipe_history ADD COLUMN IF NOT EXISTS mlr_name VARCHAR(255);
