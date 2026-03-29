-- Add city to notices for user location in listing
ALTER TABLE notices ADD COLUMN IF NOT EXISTS city text;
