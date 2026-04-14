-- ============================================================
--  Sample seed data for Dyeing Rate Calculator
-- ============================================================

-- Customers
INSERT INTO customer_master (customer_name, contact_person, phone, email, is_active) VALUES
  ('ABC Textiles Ltd', 'Ramesh Kumar', '9876543210', 'ramesh@abctextiles.com', true),
  ('BlueStar Fabrics', 'Priya Sharma', '9123456789', 'priya@bluestar.com', true),
  ('Sunrise Mills', 'Anand Patel', '9988776655', 'anand@sunrise.com', true)
ON CONFLICT DO NOTHING;

-- Chemicals (base_rate per kg)
INSERT INTO chemical_master (chemical_name, chemical_code, base_rate, unit, is_active) VALUES
  ('ORIS',          'CHEM-001', 308.00,  'kg', true),
  ('SODA ASH',      'CHEM-002',  22.50,  'kg', true),
  ('GLAUBERS SALT', 'CHEM-003',  12.00,  'kg', true),
  ('SEQUESTERING',  'CHEM-004', 145.00,  'kg', true),
  ('CAUSTIC SODA',  'CHEM-005',  35.00,  'kg', true),
  ('H2O2',          'CHEM-006',  55.00,  'kg', true),
  ('ACETIC ACID',   'CHEM-007',  48.00,  'kg', true),
  ('SOFTENER',      'CHEM-008', 120.00,  'kg', true)
ON CONFLICT DO NOTHING;

-- Dyes (base_rate per kg)
INSERT INTO dye_master (dye_name, dye_code, base_rate, color_type, is_active) VALUES
  ('REMAZOL BLUE RR',   'DYE-001', 950.00, 'Reactive', true),
  ('REMAZOL RED RB',    'DYE-002', 880.00, 'Reactive', true),
  ('REMAZOL YELLOW RR', 'DYE-003', 720.00, 'Reactive', true),
  ('NOVACRON BLUE',     'DYE-004', 1100.00,'Reactive', true),
  ('NOVACRON RED',      'DYE-005', 1050.00,'Reactive', true)
ON CONFLICT DO NOTHING;

-- Colors
INSERT INTO color_master (color_name, color_code, color_category, is_active) VALUES
  ('BARELY BLUE', 'CLR-001', 'Blue',  true),
  ('DEEP RED',    'CLR-002', 'Red',   true),
  ('SUNSET GOLD', 'CLR-003', 'Yellow', true)
ON CONFLICT DO NOTHING;

-- Lab Master (mapped to colors)
INSERT INTO lab_master (lab_name, lab_code, description, is_active, color_master_id) VALUES
  ('LAB-BARELY-BLUE', 'LB-001', 'Lab recipe for Barely Blue shade', true,
   (SELECT color_master_id FROM color_master WHERE color_name = 'BARELY BLUE')),
  ('LAB-DEEP-RED',    'LB-002', 'Lab recipe for Deep Red shade',    true,
   (SELECT color_master_id FROM color_master WHERE color_name = 'DEEP RED')),
  ('LAB-SUNSET-GOLD', 'LB-003', 'Lab recipe for Sunset Gold shade', true,
   (SELECT color_master_id FROM color_master WHERE color_name = 'SUNSET GOLD'))
ON CONFLICT DO NOTHING;

-- Process Stages for LAB-BARELY-BLUE (lab_master_id = 1)
INSERT INTO process_stage_master (lab_master_id, stage_name, stage_order, description)
SELECT lm.lab_master_id, stage.stage_name, stage.stage_order, stage.description
FROM lab_master lm,
(VALUES
  ('DEMIN',    1, 'Demineral wash'),
  ('SCOURING', 2, 'Pre-treatment scouring'),
  ('DYEING',   3, 'Main dyeing process'),
  ('SOAPING',  4, 'Post-dyeing soaping'),
  ('SOFTENING',5, 'Final softening')
) AS stage(stage_name, stage_order, description)
WHERE lm.lab_name = 'LAB-BARELY-BLUE'
ON CONFLICT DO NOTHING;

-- Chemical Usage for DEMIN stage (stage_order=1)
INSERT INTO chemical_usage (stage_id, chemical_id, dye_id, percentage, remarks)
SELECT ps.stage_id, cm.chemical_id, NULL, 0.8, 'ORIS wash'
FROM process_stage_master ps
JOIN lab_master lm ON lm.lab_master_id = ps.lab_master_id
JOIN chemical_master cm ON cm.chemical_name = 'ORIS'
WHERE lm.lab_name = 'LAB-BARELY-BLUE' AND ps.stage_name = 'DEMIN'
ON CONFLICT DO NOTHING;

INSERT INTO chemical_usage (stage_id, chemical_id, dye_id, percentage, remarks)
SELECT ps.stage_id, cm.chemical_id, NULL, 2.0, 'Sequestering agent'
FROM process_stage_master ps
JOIN lab_master lm ON lm.lab_master_id = ps.lab_master_id
JOIN chemical_master cm ON cm.chemical_name = 'SEQUESTERING'
WHERE lm.lab_name = 'LAB-BARELY-BLUE' AND ps.stage_name = 'DEMIN'
ON CONFLICT DO NOTHING;

-- Chemical Usage for SCOURING stage (stage_order=2)
INSERT INTO chemical_usage (stage_id, chemical_id, dye_id, percentage, remarks)
SELECT ps.stage_id, cm.chemical_id, NULL, 3.0, 'Caustic scouring'
FROM process_stage_master ps
JOIN lab_master lm ON lm.lab_master_id = ps.lab_master_id
JOIN chemical_master cm ON cm.chemical_name = 'CAUSTIC SODA'
WHERE lm.lab_name = 'LAB-BARELY-BLUE' AND ps.stage_name = 'SCOURING'
ON CONFLICT DO NOTHING;

INSERT INTO chemical_usage (stage_id, chemical_id, dye_id, percentage, remarks)
SELECT ps.stage_id, cm.chemical_id, NULL, 2.5, 'H2O2 bleaching'
FROM process_stage_master ps
JOIN lab_master lm ON lm.lab_master_id = ps.lab_master_id
JOIN chemical_master cm ON cm.chemical_name = 'H2O2'
WHERE lm.lab_name = 'LAB-BARELY-BLUE' AND ps.stage_name = 'SCOURING'
ON CONFLICT DO NOTHING;

-- Chemical Usage for DYEING stage (stage_order=3) - dyes
INSERT INTO chemical_usage (stage_id, chemical_id, dye_id, percentage, remarks)
SELECT ps.stage_id, NULL, dm.dye_id, 1.2, 'Blue reactive dye'
FROM process_stage_master ps
JOIN lab_master lm ON lm.lab_master_id = ps.lab_master_id
JOIN dye_master dm ON dm.dye_name = 'REMAZOL BLUE RR'
WHERE lm.lab_name = 'LAB-BARELY-BLUE' AND ps.stage_name = 'DYEING'
ON CONFLICT DO NOTHING;

INSERT INTO chemical_usage (stage_id, chemical_id, dye_id, percentage, remarks)
SELECT ps.stage_id, cm.chemical_id, NULL, 20.0, 'Salt addition'
FROM process_stage_master ps
JOIN lab_master lm ON lm.lab_master_id = ps.lab_master_id
JOIN chemical_master cm ON cm.chemical_name = 'GLAUBERS SALT'
WHERE lm.lab_name = 'LAB-BARELY-BLUE' AND ps.stage_name = 'DYEING'
ON CONFLICT DO NOTHING;

INSERT INTO chemical_usage (stage_id, chemical_id, dye_id, percentage, remarks)
SELECT ps.stage_id, cm.chemical_id, NULL, 15.0, 'Soda ash fixing'
FROM process_stage_master ps
JOIN lab_master lm ON lm.lab_master_id = ps.lab_master_id
JOIN chemical_master cm ON cm.chemical_name = 'SODA ASH'
WHERE lm.lab_name = 'LAB-BARELY-BLUE' AND ps.stage_name = 'DYEING'
ON CONFLICT DO NOTHING;

-- Chemical Usage for SOAPING stage (stage_order=4)
INSERT INTO chemical_usage (stage_id, chemical_id, dye_id, percentage, remarks)
SELECT ps.stage_id, cm.chemical_id, NULL, 1.0, 'Acetic acid neutralise'
FROM process_stage_master ps
JOIN lab_master lm ON lm.lab_master_id = ps.lab_master_id
JOIN chemical_master cm ON cm.chemical_name = 'ACETIC ACID'
WHERE lm.lab_name = 'LAB-BARELY-BLUE' AND ps.stage_name = 'SOAPING'
ON CONFLICT DO NOTHING;

-- Chemical Usage for SOFTENING stage (stage_order=5)
INSERT INTO chemical_usage (stage_id, chemical_id, dye_id, percentage, remarks)
SELECT ps.stage_id, cm.chemical_id, NULL, 1.5, 'Cationic softener'
FROM process_stage_master ps
JOIN lab_master lm ON lm.lab_master_id = ps.lab_master_id
JOIN chemical_master cm ON cm.chemical_name = 'SOFTENER'
WHERE lm.lab_name = 'LAB-BARELY-BLUE' AND ps.stage_name = 'SOFTENING'
ON CONFLICT DO NOTHING;
