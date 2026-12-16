CREATE SCHEMA IF NOT EXISTS portfolio_analytics;

CREATE TABLE IF NOT EXISTS portfolio_analytics.daily_counts (
  day date NOT NULL,
  kind text NOT NULL CHECK (kind IN ('total','page','city','country','source')),
  bucket text NOT NULL CHECK (char_length(bucket) BETWEEN 1 AND 200),
  label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 200),
  views bigint NOT NULL DEFAULT 0 CHECK (views >= 0),
  visits bigint NOT NULL DEFAULT 0 CHECK (visits >= 0),
  PRIMARY KEY (day, kind, bucket)
);

CREATE TABLE IF NOT EXISTS portfolio_analytics.login_window (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  started_at timestamptz NOT NULL,
  attempts integer NOT NULL CHECK (attempts >= 0)
);
