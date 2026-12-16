-- Session notification metadata, separate from aggregate/session analytics tables.
CREATE TABLE IF NOT EXISTS portfolio_analytics.session_email_state (
 session_id uuid PRIMARY KEY REFERENCES portfolio_analytics.sessions(session_id) ON DELETE CASCADE,
 source text NOT NULL,
 region text,
 browser text NOT NULL,
 os text NOT NULL,
 leave_at timestamptz,
 last_checkpoint integer NOT NULL DEFAULT 0 CHECK(last_checkpoint>=0),
 final_seen timestamptz
);
