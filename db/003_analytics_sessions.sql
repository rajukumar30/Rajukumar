-- Short-lived, pseudonymous first-party browser-tab sessions.
-- No names, addresses, raw IPs, user-agent strings or exact locations.
CREATE TABLE IF NOT EXISTS portfolio_analytics.sessions (
  session_id uuid PRIMARY KEY,
  started_at timestamptz NOT NULL DEFAULT now(),
  last_seen timestamptz NOT NULL DEFAULT now(),
  country text NOT NULL CHECK (country = 'Unknown' OR country ~ '^[A-Z]{2}$'),
  device text NOT NULL CHECK (device IN ('Desktop','Mobile','Tablet','Unknown')),
  visible_seconds integer NOT NULL DEFAULT 0 CHECK (visible_seconds BETWEEN 0 AND 86400),
  event_count integer NOT NULL DEFAULT 0 CHECK (event_count BETWEEN 0 AND 100)
);
CREATE INDEX IF NOT EXISTS analytics_sessions_started_idx ON portfolio_analytics.sessions(started_at);
CREATE INDEX IF NOT EXISTS analytics_sessions_seen_idx ON portfolio_analytics.sessions(last_seen DESC);
CREATE TABLE IF NOT EXISTS portfolio_analytics.session_events (
  event_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES portfolio_analytics.sessions(session_id) ON DELETE CASCADE,
  occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  kind text NOT NULL CHECK (kind IN ('view','action')),
  page text NOT NULL CHECK (page IN ('/','/projects','/resume')),
  action text CHECK (action IN ('resume_download','resume_open','hire_me','linkedin','github','whatsapp','instagram','email','phone')),
  CHECK ((kind='view' AND action IS NULL) OR (kind='action' AND action IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS analytics_session_events_time_idx ON portfolio_analytics.session_events(session_id,occurred_at,event_id);
