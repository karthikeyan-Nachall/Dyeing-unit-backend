-- Migration: Create Enquiry Table and Permissions
-- Created: 2026-04-24

-- 1. Create Enquiry Table
CREATE TABLE IF NOT EXISTS enquiry (
    id SERIAL PRIMARY KEY,
    self_service BOOLEAN DEFAULT FALSE,
    customer_name VARCHAR(255),
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    priority INTEGER DEFAULT 1, -- 0: very low, 1: low, 2: high, 3: very high
    status INTEGER DEFAULT 1,   -- 0: proceeding, 1: pending, 2: onhold, 3: cancelled
    customer_master_id INTEGER REFERENCES customer_master(customer_id),
    fabric_id INTEGER REFERENCES fabric_master(fabric_id),
    light_source_id INTEGER REFERENCES light_source_master(light_source_id),
    assigned_to INTEGER REFERENCES user_management(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Add Enquiry Permissions
-- Note: 'assign' and 'change_status' are new permission types
INSERT INTO permissions (module_name, permission_type, description)
VALUES 
    ('Enquiry', 'read', 'View enquiries'),
    ('Enquiry', 'create', 'Create new enquiries'),
    ('Enquiry', 'update', 'Edit enquiry basics'),
    ('Enquiry', 'delete', 'Remove enquiries'),
    ('Enquiry', 'assign', 'Assign enquiries to users'),
    ('Enquiry', 'change_status', 'Change enquiry status')
ON CONFLICT (module_name, permission_type) DO NOTHING;

-- 3. Automatically grant all Enquiry permissions to 'Admin' roles (case-insensitive)
DO $$
DECLARE
    admin_role_id INTEGER;
    perm_record RECORD;
BEGIN
    FOR admin_role_id IN SELECT id FROM roles WHERE LOWER(name) = 'admin' LOOP
        FOR perm_record IN SELECT id FROM permissions WHERE module_name = 'Enquiry' LOOP
            INSERT INTO role_permissions (role_id, permission_id)
            VALUES (admin_role_id, perm_record.id)
            ON CONFLICT DO NOTHING;
        END LOOP;
    END LOOP;
END $$;
