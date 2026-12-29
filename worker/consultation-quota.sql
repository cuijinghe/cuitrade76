-- Apply only after owner approval, to the existing D1 database. No customer data is read or modified.
CREATE TABLE IF NOT EXISTS trade_ai_daily_quota (
  utc_day TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL CHECK (attempts >= 0)
);
