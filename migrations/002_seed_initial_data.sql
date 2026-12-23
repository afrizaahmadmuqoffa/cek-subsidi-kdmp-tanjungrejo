INSERT INTO products (name, unit, max_quota, period_type, display_order) VALUES
('Gas LPG 3 kg', 'tabung', 1, 'WEEKLY', 1),
('Minyakita', 'liter', 4, 'WEEKLY', 2),
('Raja Gula', 'kg', 4, 'WEEKLY', 3),
('Beras SPHP', 'karung', 4, 'WEEKLY', 4)
ON CONFLICT DO NOTHING;
