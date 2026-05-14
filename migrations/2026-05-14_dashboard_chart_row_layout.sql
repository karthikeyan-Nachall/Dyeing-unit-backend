CREATE TABLE IF NOT EXISTS public.dashboard_chart_row_layout (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chart_row_layout_json text,
  table_row_layout_json text,
  updated_at timestamptz DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO public.dashboard_chart_row_layout (chart_row_layout_json)
SELECT NULL
WHERE NOT EXISTS (SELECT 1 FROM public.dashboard_chart_row_layout);
