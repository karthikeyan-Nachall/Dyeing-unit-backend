-- ============================================================
-- RBAC System: permissions, roles, role_permissions
-- Created: 2026-04-21
-- ============================================================

-- 1. Permissions Table
CREATE TABLE IF NOT EXISTS permissions (
    id SERIAL PRIMARY KEY,
    module_name VARCHAR(100) NOT NULL,
    permission_type VARCHAR(50) NOT NULL,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(module_name, permission_type)
);

-- 2. Roles Table
CREATE TABLE IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

DROP TRIGGER IF EXISTS update_roles_updated_at ON roles;
CREATE TRIGGER update_roles_updated_at BEFORE UPDATE
    ON roles FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 3. Role Permissions Junction Table
CREATE TABLE IF NOT EXISTS role_permissions (
    id SERIAL PRIMARY KEY,
    role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(role_id, permission_id)
);

CREATE INDEX IF NOT EXISTS idx_role_permissions_role ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission ON role_permissions(permission_id);

-- 4. Seed Default Permissions (5 modules × 4 CRUD types = 20 rows)
INSERT INTO permissions (module_name, permission_type, description) VALUES
    ('Masters',         'create', 'Create master records'),
    ('Masters',         'read',   'View master records'),
    ('Masters',         'update', 'Update master records'),
    ('Masters',         'delete', 'Delete master records'),
    ('Orders',          'create', 'Create orders'),
    ('Orders',          'read',   'View orders'),
    ('Orders',          'update', 'Update orders'),
    ('Orders',          'delete', 'Delete orders'),
    ('Lab',             'create', 'Create lab records'),
    ('Lab',             'read',   'View lab records'),
    ('Lab',             'update', 'Update lab records'),
    ('Lab',             'delete', 'Delete lab records'),
    ('RateCalculator',  'create', 'Create rate calculations'),
    ('RateCalculator',  'read',   'View rate calculations'),
    ('RateCalculator',  'update', 'Update rate calculations'),
    ('RateCalculator',  'delete', 'Delete rate calculations'),
    ('DyeingOverview',  'create', 'Create dyeing entries'),
    ('DyeingOverview',  'read',   'View dyeing overview'),
    ('DyeingOverview',  'update', 'Update dyeing entries'),
    ('DyeingOverview',  'delete', 'Delete dyeing entries')
ON CONFLICT (module_name, permission_type) DO NOTHING;

-- 5. Seed Default Admin Role
INSERT INTO roles (name, description) VALUES
    ('Admin', 'Full system access with all permissions')
ON CONFLICT (name) DO NOTHING;

-- 6. Assign ALL permissions to Admin role
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'Admin'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- 7. Remove static role constraint from user_management
-- so dynamically created roles can be assigned
ALTER TABLE user_management DROP CONSTRAINT IF EXISTS valid_role;
