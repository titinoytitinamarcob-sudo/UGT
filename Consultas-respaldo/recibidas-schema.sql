CREATE TABLE IF NOT EXISTS consultations (
  id TEXT PRIMARY KEY NOT NULL,
  recipient TEXT NOT NULL,
  category TEXT NOT NULL,
  question TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_consultations_created_at ON consultations(created_at DESC);
