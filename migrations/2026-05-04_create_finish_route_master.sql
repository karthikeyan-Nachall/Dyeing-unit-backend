-- Create finish_route_master table
CREATE TABLE IF NOT EXISTS public.finish_route_master (
    route_id SERIAL PRIMARY KEY,
    route_name VARCHAR(255) NOT NULL,
    description TEXT,
    rate DECIMAL(10, 2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add sample data (optional)
-- INSERT INTO public.finish_route_master (route_name, description, rate) VALUES ('Default Finish', 'Standard finishing process', 0.00);
