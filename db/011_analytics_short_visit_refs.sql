-- A short visit code comes from the unique daily email-attempt ordinal at
-- the first reserved report. Keep the durable session UUID as the actual key.
CREATE TABLE IF NOT EXISTS portfolio_analytics.session_email_refs (
  session_id uuid PRIMARY KEY REFERENCES portfolio_analytics.sessions(session_id) ON DELETE CASCADE,
  reference_day date NOT NULL,
  visit_number integer NOT NULL CHECK (visit_number BETWEEN 1 AND 999),
  UNIQUE(reference_day,visit_number)
);
