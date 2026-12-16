CREATE TABLE IF NOT EXISTS portfolio_analytics.daily_engagement (
  day date NOT NULL,
  kind text NOT NULL CHECK (kind IN ('device','region','browser','os','action','duration')),
  bucket text NOT NULL CHECK (char_length(bucket) BETWEEN 1 AND 200),
  label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 200),
  value bigint NOT NULL CHECK (value >= 0),
  samples bigint NOT NULL DEFAULT 0 CHECK (samples >= 0),
  PRIMARY KEY (day, kind, bucket)
);
