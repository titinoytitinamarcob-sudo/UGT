CREATE TABLE IF NOT EXISTS consultation_attachments (
  id TEXT PRIMARY KEY NOT NULL,
  consultation_id TEXT NOT NULL,
  object_key TEXT NOT NULL UNIQUE,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (consultation_id) REFERENCES consultations(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_consultation_attachments_consultation
  ON consultation_attachments(consultation_id, created_at);
