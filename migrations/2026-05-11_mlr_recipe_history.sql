-- Versioned MLR / master recipe snapshots for Rate Calculator history (not quotations)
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
