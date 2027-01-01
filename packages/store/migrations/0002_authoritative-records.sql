CREATE TABLE records (
  id TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL,
  schema_version INTEGER NOT NULL CHECK (schema_version > 0),
  payload TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  recorded_at TEXT NOT NULL
);

CREATE INDEX records_kind_idx ON records (kind);

CREATE TRIGGER records_reject_update
BEFORE UPDATE ON records
BEGIN
  SELECT RAISE(ABORT, 'authoritative records are append-only: UPDATE is forbidden');
END;

CREATE TRIGGER records_reject_delete
BEFORE DELETE ON records
BEGIN
  SELECT RAISE(ABORT, 'authoritative records are append-only: DELETE is forbidden');
END;

CREATE TABLE artefact_captures (
  id TEXT PRIMARY KEY NOT NULL,
  sha256 TEXT NOT NULL,
  source_json TEXT NOT NULL,
  capture_json TEXT NOT NULL,
  adapter_json TEXT NOT NULL,
  recorded_at TEXT NOT NULL
);

CREATE INDEX artefact_captures_sha256_idx ON artefact_captures (sha256);

CREATE TRIGGER artefact_captures_reject_update
BEFORE UPDATE ON artefact_captures
BEGIN
  SELECT RAISE(ABORT, 'artefact captures are append-only: UPDATE is forbidden');
END;

CREATE TRIGGER artefact_captures_reject_delete
BEFORE DELETE ON artefact_captures
BEGIN
  SELECT RAISE(ABORT, 'artefact captures are append-only: DELETE is forbidden');
END;
