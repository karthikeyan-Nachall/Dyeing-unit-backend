-- Migration: Add Fabric and Light Source Master tables
-- Date: 2026-04-20

-- Create Fabric Master Table
CREATE TABLE IF NOT EXISTS fabric_master (
    fabric_id     SERIAL PRIMARY KEY,
    fabric_name   VARCHAR(255) NOT NULL,
    description   TEXT,
    is_active     BOOLEAN DEFAULT TRUE,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Light Source Master Table
CREATE TABLE IF NOT EXISTS light_source_master (
    light_source_id   SERIAL PRIMARY KEY,
    light_source_name VARCHAR(255) NOT NULL,
    description       TEXT,
    is_active         BOOLEAN DEFAULT TRUE,
    created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Add updated_at triggers
DROP TRIGGER IF EXISTS update_fabric_master_updated_at ON fabric_master;
CREATE TRIGGER update_fabric_master_updated_at BEFORE UPDATE
    ON fabric_master FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_light_source_master_updated_at ON light_source_master;
CREATE TRIGGER update_light_source_master_updated_at BEFORE UPDATE
    ON light_source_master FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
