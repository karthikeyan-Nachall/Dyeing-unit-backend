-- Add total_cost and cost_breakdown columns to the order table
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS total_cost NUMERIC;
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS cost_breakdown JSONB;
