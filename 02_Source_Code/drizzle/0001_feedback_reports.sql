CREATE TABLE IF NOT EXISTS feedback_reports (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  email TEXT NOT NULL,
  issue_keys TEXT NOT NULL,
  description TEXT NOT NULL,
  context_json TEXT NOT NULL,
  client_json TEXT NOT NULL,
  image_key TEXT
);

CREATE INDEX IF NOT EXISTS feedback_reports_created_at_idx ON feedback_reports(created_at);
