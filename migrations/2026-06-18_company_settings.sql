-- Singleton company branding / master settings (used app-wide)
CREATE TABLE IF NOT EXISTS company_settings (
    id                    INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    company_name          VARCHAR(255) NOT NULL DEFAULT 'Ganapathy Process',
    address               TEXT DEFAULT '123 Industrial Area, Tirupur - 641652',
    email                 VARCHAR(255) DEFAULT 'contact@Ganapathyprocess.com',
    phone                 VARCHAR(64) DEFAULT '',
    logo_url              TEXT,
    tagline               VARCHAR(255) DEFAULT 'Dyeing Architect',
    terms_and_conditions  TEXT DEFAULT E'The fabric swatch provided represents the requested specification.\nTolerances of +/- 5% on dimensions are acceptable.\nAll tests are conducted under standardized conditions.\nDisputes are subject to local jurisdiction.\nThe card is valid for 30 days from the date of approval.',
    updated_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO company_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

DROP TRIGGER IF EXISTS update_company_settings_updated_at ON company_settings;
CREATE TRIGGER update_company_settings_updated_at BEFORE UPDATE
    ON company_settings FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
