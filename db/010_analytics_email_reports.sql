-- Additive audit log. One durable record per claimed report, scoped to the
-- existing anonymous session and its 30-day cascading retention.
CREATE TABLE IF NOT EXISTS portfolio_analytics.session_email_reports (
  session_id uuid NOT NULL REFERENCES portfolio_analytics.sessions(session_id) ON DELETE CASCADE,
  report_key text NOT NULL CHECK (char_length(report_key) BETWEEN 1 AND 80),
  kind text NOT NULL CHECK (kind IN ('checkpoint','final')),
  checkpoint integer NOT NULL CHECK (checkpoint>=0),
  observed_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  quota_day date,
  status text NOT NULL CHECK (status IN ('pending','accepted','rejected','unconfirmed','failed','quota_skipped')),
  subject text CHECK (char_length(subject)<=300),
  http_status integer CHECK (http_status BETWEEN 100 AND 599),
  PRIMARY KEY(session_id,report_key),
  CHECK ((status='pending')=(completed_at IS NULL)),
  CHECK ((status='quota_skipped')=(quota_day IS NULL))
);
CREATE INDEX IF NOT EXISTS analytics_email_reports_session_time_idx
  ON portfolio_analytics.session_email_reports(session_id,created_at DESC,report_key);
