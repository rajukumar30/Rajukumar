-- Nullable for backwards compatibility. Store only coarse network estimates,
-- never the IP, GPS coordinates, or postal codes.
ALTER TABLE portfolio_analytics.sessions ADD COLUMN IF NOT EXISTS location_detail jsonb
  CHECK (location_detail IS NULL OR (jsonb_typeof(location_detail)='object' AND octet_length(location_detail::text)<=1024));
