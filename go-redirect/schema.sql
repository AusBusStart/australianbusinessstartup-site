-- Live D1 database abs-signup-consent (binding CONSENT_DB).
-- The table already exists. Applying this file adds the rate-limit index.

CREATE TABLE IF NOT EXISTS signup_consent (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT,
  form_key TEXT NOT NULL,
  form_url TEXT,
  ip_address TEXT,
  wording_commit TEXT,
  sender_status INTEGER
);

CREATE INDEX IF NOT EXISTS idx_signup_consent_ip_created ON signup_consent (ip_address, created_at);
