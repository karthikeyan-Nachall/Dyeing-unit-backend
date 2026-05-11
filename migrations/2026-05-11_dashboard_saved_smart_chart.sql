-- Persist smart-chart definitions from the dashboard chat assistant.

CREATE TABLE IF NOT EXISTS public.dashboard_saved_smart_chart (
  id                     UUID PRIMARY KEY,
  title                  VARCHAR(512) NOT NULL,
  chart_type             VARCHAR(32)  NOT NULL,
  x_key                  VARCHAR(255) NOT NULL,
  y_key                  VARCHAR(255) NOT NULL,
  sql_query              TEXT         NOT NULL,
  chart_theme_json       TEXT,
  document_css           TEXT,
  chart_html_snapshot    TEXT,
  chart_preset           VARCHAR(128),
  chart_render_spec_json TEXT,
  drill_down_json        TEXT,
  display_order          INTEGER,
  created_at             TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at             TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- `created_at DESC` powers the default newest-first listing on the dashboard.
CREATE INDEX IF NOT EXISTS idx_dashboard_saved_smart_chart_created
  ON public.dashboard_saved_smart_chart (created_at DESC);

-- `display_order ASC NULLS LAST` powers the user-controlled rearrangement;
-- unranked rows sort after ranked ones, then fall back to created_at order.
CREATE INDEX IF NOT EXISTS idx_dashboard_saved_smart_chart_display_order
  ON public.dashboard_saved_smart_chart (display_order ASC NULLS LAST);
