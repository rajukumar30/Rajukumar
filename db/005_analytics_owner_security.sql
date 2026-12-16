CREATE TABLE IF NOT EXISTS portfolio_analytics.admin_credentials (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 password_hash text,
 version bigint NOT NULL DEFAULT 1 CHECK(version>0)
);
INSERT INTO portfolio_analytics.admin_credentials(singleton) VALUES(true) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS portfolio_analytics.admin_sessions (
 token_hash text PRIMARY KEY CHECK(token_hash ~ '^[a-f0-9]{64}$'),
 version bigint NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL,
 revoked_at timestamptz
);
CREATE INDEX IF NOT EXISTS analytics_admin_sessions_expiry_idx ON portfolio_analytics.admin_sessions(expires_at);
CREATE TABLE IF NOT EXISTS portfolio_analytics.admin_resets (
 token_hash text PRIMARY KEY CHECK(token_hash ~ '^[a-f0-9]{64}$'),
 version bigint NOT NULL,
 expires_at timestamptz NOT NULL,
 used_at timestamptz
);
CREATE INDEX IF NOT EXISTS analytics_admin_resets_expiry_idx ON portfolio_analytics.admin_resets(expires_at);
CREATE TABLE IF NOT EXISTS portfolio_analytics.admin_rate_windows (
 purpose text PRIMARY KEY CHECK(purpose IN ('login','reset_request','reset_submit','change')),
 started_at timestamptz NOT NULL,
 attempts integer NOT NULL CHECK(attempts>=0)
);
