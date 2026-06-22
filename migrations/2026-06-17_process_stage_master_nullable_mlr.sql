-- Process stages are global templates in MLR Stage Master; mlr_id is optional
-- and only set when a stage is tied to a specific MLR recipe.
ALTER TABLE process_stage_master
  ALTER COLUMN mlr_id DROP NOT NULL;
