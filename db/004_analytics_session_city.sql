-- Add coarse, approximate network city to short-lived session records.
-- Existing rows remain NULL; no historical location reconstruction.
ALTER TABLE portfolio_analytics.sessions
  ADD COLUMN IF NOT EXISTS city text CHECK (city IS NULL OR char_length(city) BETWEEN 1 AND 80);
