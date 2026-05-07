-- Create process_routes table
CREATE TABLE IF NOT EXISTS public.process_route_master (
    route_id SERIAL PRIMARY KEY,
    route_name VARCHAR(255) NOT NULL,
    description TEXT,
    rate DECIMAL(10, 2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add sample data (optional)
-- INSERT INTO public.process_route_master (route_name, description, rate) VALUES ('Default Route', 'Standard dyeing process', 0.00);
