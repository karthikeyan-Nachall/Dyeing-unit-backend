-- Persist data tables the user pinned from the dashboard chat assistant.

CREATE TABLE IF NOT EXISTS public.dashboard_saved_smart_table (
  id            UUID PRIMARY KEY,
  title         VARCHAR(512) NOT NULL,
  sql_query     TEXT         NOT NULL,
  row_count     INTEGER,
  display_order INTEGER,
  created_at    TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- `created_at DESC` powers the default newest-first listing on the dashboard.
CREATE INDEX IF NOT EXISTS idx_dashboard_saved_smart_table_created
  ON public.dashboard_saved_smart_table (created_at DESC);

-- `display_order ASC NULLS LAST` powers the user-controlled rearrangement;
-- unranked rows sort after ranked ones, then fall back to created_at order.
CREATE INDEX IF NOT EXISTS idx_dashboard_saved_smart_table_display_order
  ON public.dashboard_saved_smart_table (display_order ASC NULLS LAST, created_at DESC);
