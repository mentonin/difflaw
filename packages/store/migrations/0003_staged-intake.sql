CREATE TABLE source_captures (
  id TEXT PRIMARY KEY NOT NULL,
  sha256 TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  source_json TEXT NOT NULL,
  capture_json TEXT NOT NULL,
  recorded_at TEXT NOT NULL
);

CREATE INDEX source_captures_sha256_idx ON source_captures (sha256);

CREATE TRIGGER source_captures_reject_update
BEFORE UPDATE ON source_captures
BEGIN
  SELECT RAISE(ABORT, 'source captures are append-only: UPDATE is forbidden');
END;

CREATE TRIGGER source_captures_reject_delete
BEFORE DELETE ON source_captures
BEGIN
  SELECT RAISE(ABORT, 'source captures are append-only: DELETE is forbidden');
END;
