-- Batch production workflow: per-route weights, timings, attended-by, special flags.
CREATE TABLE IF NOT EXISTS public.batch_route_progress (
    id SERIAL PRIMARY KEY,
    batch_internal_id INTEGER NOT NULL REFERENCES public.batch(id) ON DELETE CASCADE,
    enquiry_id INTEGER NOT NULL REFERENCES public.enquiry(id) ON DELETE CASCADE,
    enquiry_item_id INTEGER NOT NULL REFERENCES public.enquiry_item(id) ON DELETE CASCADE,
    quotation_order_id INTEGER REFERENCES public."order"(id) ON DELETE SET NULL,
    enquiry_item_saved_mlr_id INTEGER REFERENCES public.enquiry_item_saved_mlr(id) ON DELETE SET NULL,
    route_kind VARCHAR(20) NOT NULL CHECK (route_kind IN ('process', 'finish')),
    process_route_id INTEGER REFERENCES public.process_route_master(route_id),
    finish_route_id INTEGER REFERENCES public.finish_route_master(route_id),
    step_sequence SMALLINT NOT NULL CHECK (step_sequence >= 0),
    status VARCHAR(30) NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
    in_weight DECIMAL(12, 3),
    out_weight DECIMAL(12, 3),
    process_start_time TIMESTAMPTZ,
    process_end_time TIMESTAMPTZ,
    attended_by_user_id INTEGER REFERENCES public.user_management(id) ON DELETE SET NULL,
    mrs_match BOOLEAN,
    additional_dyes_color BOOLEAN,
    ghs_achievable BOOLEAN,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT batch_route_progress_route_check CHECK (
        (route_kind = 'process' AND process_route_id IS NOT NULL AND finish_route_id IS NULL)
        OR (route_kind = 'finish' AND finish_route_id IS NOT NULL AND process_route_id IS NULL)
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_batch_route_progress_process
    ON public.batch_route_progress (batch_internal_id, process_route_id)
    WHERE route_kind = 'process';

CREATE UNIQUE INDEX IF NOT EXISTS idx_batch_route_progress_finish
    ON public.batch_route_progress (batch_internal_id, finish_route_id)
    WHERE route_kind = 'finish';

CREATE INDEX IF NOT EXISTS idx_batch_route_progress_batch ON public.batch_route_progress (batch_internal_id);
