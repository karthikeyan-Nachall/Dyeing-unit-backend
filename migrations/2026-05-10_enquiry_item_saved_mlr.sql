-- Saved MLR snapshot per enquiry line (Rate Calculator → Quotation Management)
CREATE TABLE IF NOT EXISTS public.enquiry_item_saved_mlr (
    id SERIAL PRIMARY KEY,
    enquiry_id INTEGER NOT NULL REFERENCES public.enquiry(id) ON DELETE CASCADE,
    enquiry_item_id INTEGER NOT NULL UNIQUE REFERENCES public.enquiry_item(id) ON DELETE CASCADE,
    customer_id INTEGER NOT NULL REFERENCES public.customer_master(customer_id) ON DELETE RESTRICT,
    mlr_id INTEGER NOT NULL REFERENCES public.mlr_master(id) ON DELETE RESTRICT,
    recipe JSONB NOT NULL DEFAULT '[]'::jsonb,
    cost_breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_cost NUMERIC(16, 4),
    process_route_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    finish_route_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_enquiry_item_saved_mlr_enquiry_id
    ON public.enquiry_item_saved_mlr(enquiry_id);
