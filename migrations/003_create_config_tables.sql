-- Create config_options table for storing dropdown configurations
CREATE TABLE IF NOT EXISTS config_options (
    id SERIAL PRIMARY KEY,
    config_type VARCHAR(50) NOT NULL,
    option_value VARCHAR(200) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(config_type, option_value)
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_config_type ON config_options(config_type, is_active);
CREATE INDEX IF NOT EXISTS idx_config_display_order ON config_options(config_type, display_order);

-- Create trigger to update updated_at timestamp
-- Drop trigger if it exists before creating
DROP TRIGGER IF EXISTS update_config_options_updated_at ON config_options;

CREATE TRIGGER update_config_options_updated_at BEFORE UPDATE
    ON config_options FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Insert some default values
INSERT INTO config_options (config_type, option_value, display_order) VALUES
('machine', 'Machine A1', 1),
('machine', 'Machine A2', 2),
('machine', 'Machine B1', 3),
('machine', 'Machine B2', 4),
('machine', 'Machine C1', 5),
('customer', 'ABC Textiles', 1),
('customer', 'XYZ Industries', 2),
('customer', 'DEF Company', 3),
('customer', 'GHI Textiles', 4)
ON CONFLICT (config_type, option_value) DO NOTHING;


