CREATE TABLE IF NOT EXISTS portfolio_analytics.visit_alert_settings (
  singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
  enabled boolean NOT NULL DEFAULT true,
  enabled_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO portfolio_analytics.visit_alert_settings(singleton) VALUES(true) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS portfolio_analytics.visit_alert_claims (
  session_id uuid PRIMARY KEY REFERENCES portfolio_analytics.sessions(session_id) ON DELETE CASCADE,
  claimed_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS portfolio_analytics.visit_alert_quota (
  day date PRIMARY KEY,
  attempted integer NOT NULL CHECK(attempted BETWEEN 0 AND 80),
  sent integer NOT NULL DEFAULT 0 CHECK(sent>=0),
  failed integer NOT NULL DEFAULT 0 CHECK(failed>=0),
  CHECK(sent+failed<=attempted)
);
