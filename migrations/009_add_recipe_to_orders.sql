-- Migration: Add recipe column to order table
-- Description: Stores the full list of stages and chemicals/dyes for quotations.

ALTER TABLE "order" ADD COLUMN IF NOT EXISTS recipe JSONB;

-- Log the migration
COMMENT ON COLUMN "order".recipe IS 'Full detailed recipe (JSON array of stages and items) for quotations';
