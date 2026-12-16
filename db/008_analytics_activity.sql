-- Additive migration: older deployments can keep writing their existing records.
ALTER TABLE portfolio_analytics.sessions ADD COLUMN IF NOT EXISTS activity_count integer NOT NULL DEFAULT 0 CHECK (activity_count BETWEEN 0 AND 500);
CREATE TABLE IF NOT EXISTS portfolio_analytics.session_activity (
  event_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES portfolio_analytics.sessions(session_id) ON DELETE CASCADE,
  occurred_at timestamptz NOT NULL,
  page text NOT NULL CHECK (page IN ('/','/projects','/resume')),
  detail jsonb NOT NULL CHECK (jsonb_typeof(detail)='object' AND octet_length(detail::text)<=512)
);
CREATE INDEX IF NOT EXISTS analytics_activity_session_time_idx ON portfolio_analytics.session_activity(session_id,occurred_at,event_id);
