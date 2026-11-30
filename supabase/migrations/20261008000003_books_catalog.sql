-- Sample catalog with fictional titles. Replace it with your own products (or edit them in
-- Settings → Books). Prices are in the currency configured in app settings.
insert into public.books (code, name, category, unit_value, language, sort_order) values
  ('GDA', 'Sample Reference Set (3 volumes)', 'Reference', 50.00, 'English', 1),
  ('FTH', 'Sample Title: Cooking Basics', 'Standard', 10.00, 'English', 2),
  ('HYP', 'Sample Title: Healthy Plates', 'Standard', 10.00, 'English', 3),
  ('NML', 'Sample Title: Nutrition Manual', 'Standard', 10.00, 'English', 4),
  ('EGS', 'Sample Title: Exercise Guidelines', 'Standard', 10.00, 'English', 5),
  ('HVS', 'Sample Title: Vitality Secrets', 'Standard', 10.00, 'English', 6),
  ('SWH', 'Sample Title: Seasonal Recipes', 'Standard', 10.00, 'English', 7),
  ('PATS', 'Sample Title: Calm Above the Storm', 'Standard', 10.00, 'English', 8),
  ('SMB', 'Sample Booklet', 'Booklet', 2.00, 'English', 9),
  ('SMF', 'Sample Flyer', 'Flyer', 0.20, 'English', 10)
on conflict (code) do nothing;
