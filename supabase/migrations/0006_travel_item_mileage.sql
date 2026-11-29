-- Mileage travel items: miles × rate, no receipt required.
-- Additive and nullable: existing items are unaffected (they stay ordinary cost items).
ALTER TABLE travel_expense_items
  ADD COLUMN IF NOT EXISTS miles numeric(7, 1),
  ADD COLUMN IF NOT EXISTS rate_per_mile numeric(5, 3);
