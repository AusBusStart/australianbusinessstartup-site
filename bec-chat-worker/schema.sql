-- Anonymised Ask Bec topic notes. Binding TOPIC_NOTES_DB.
-- Stores a Brisbane date, a generic 5–10 word topic, and matched page slugs.
-- No IP address, user-agent, session identifier, or raw question text.

CREATE TABLE IF NOT EXISTS topic_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asked_date TEXT NOT NULL,
  topic_note TEXT NOT NULL,
  matched_slugs TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_topic_notes_asked_date ON topic_notes (asked_date);
