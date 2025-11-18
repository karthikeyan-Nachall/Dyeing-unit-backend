-- Insert sample data for testing
INSERT INTO dyeing_entries (
    entry_date, 
    machine, 
    color, 
    customer, 
    dc_no, 
    weight, 
    loading_time, 
    unloading_time, 
    total_hours, 
    process, 
    remarks
) VALUES 
(
    '2024-10-27',
    'Machine A1',
    'Navy Blue',
    'ABC Textiles',
    'DC001',
    '500 kg',
    '08:00:00',
    '16:00:00',
    '8',
    'Reactive Dyeing',
    'Standard process completed'
),
(
    '2024-10-27',
    'Machine B2',
    'Black',
    'XYZ Industries',
    'DC002',
    '450 kg',
    '09:00:00',
    '17:30:00',
    '8.5',
    'Disperse Dyeing',
    'Quality check pending'
);


