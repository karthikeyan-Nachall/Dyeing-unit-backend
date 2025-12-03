-- Create user_management table for user management
CREATE TABLE IF NOT EXISTS user_management (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255),
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'data_entry',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT valid_role CHECK (role IN ('admin', 'data_entry'))
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_user_management_username ON user_management(username);
CREATE INDEX IF NOT EXISTS idx_user_management_role ON user_management(role);
CREATE INDEX IF NOT EXISTS idx_user_management_is_active ON user_management(is_active);

-- Create trigger to update updated_at timestamp
DROP TRIGGER IF EXISTS update_user_management_updated_at ON user_management;

CREATE TRIGGER update_user_management_updated_at BEFORE UPDATE
    ON user_management FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Insert default admin user (password: admin123)
-- Password is hashed using bcrypt with salt rounds 10
-- Default credentials: username='admin', password='admin123'
INSERT INTO user_management (username, email, password, role, is_active)
VALUES (
    'admin',
    'admin@dyeingunit.com',
    '$2b$10$kgB2Y5iLyKyXSVN6a8D97.Im12DdbzmLJYWQk6RI8umunqJ7DP4/m',
    'admin',
    true
)
ON CONFLICT (username) DO NOTHING;

