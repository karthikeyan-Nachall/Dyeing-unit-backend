-- Create dyeing_entries table
CREATE TABLE IF NOT EXISTS dyeing_entries (
    id SERIAL PRIMARY KEY,
    entry_date DATE NOT NULL,
    machine VARCHAR(100) NOT NULL,
    color VARCHAR(100) NOT NULL,
    customer VARCHAR(200) NOT NULL,
    dc_no VARCHAR(100) NOT NULL,
    weight VARCHAR(50) NOT NULL,
    loading_time TIME NOT NULL,
    unloading_time TIME NOT NULL,
    total_hours VARCHAR(20) NOT NULL,
    process VARCHAR(150) NOT NULL,
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_dyeing_entries_date ON dyeing_entries(entry_date DESC);
CREATE INDEX IF NOT EXISTS idx_dyeing_entries_machine ON dyeing_entries(machine);
CREATE INDEX IF NOT EXISTS idx_dyeing_entries_customer ON dyeing_entries(customer);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Drop trigger if it exists before creating
DROP TRIGGER IF EXISTS update_dyeing_entries_updated_at ON dyeing_entries;

CREATE TRIGGER update_dyeing_entries_updated_at BEFORE UPDATE
    ON dyeing_entries FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();


