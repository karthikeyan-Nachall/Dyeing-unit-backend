-- Per-route confirmed rates on quotation orders (process + finish)
ALTER TABLE "order" ADD COLUMN IF NOT EXISTS quotation_route_confirmed_rates JSONB DEFAULT '[]'::jsonb;

COMMENT ON COLUMN "order".quotation_route_confirmed_rates IS
  'Quotation workflow: [{ "kind": "process"|"finish", "routeId": number, "confirmedRate": number }]';
