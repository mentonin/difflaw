import { DatabaseSync } from 'node:sqlite';
import {
  canonicalJson,
  createRecordId,
  type CaptureMetadata,
  type OfficialSource,
  type RecordId,
} from '@difflaw/core';
import { resolveDatabasePath } from './data-dir.js';
import { sha256Hex } from './artefact-store.js';
import { migrateDatabase } from './migrations.js';

export interface AuthoritativeRecordDraft {
  readonly id: RecordId;
  readonly kind: string;
  readonly schemaVersion: number;
  readonly payload: unknown;
}

export interface AuthoritativeRecord {
  readonly id: RecordId;
  readonly kind: string;
  readonly schemaVersion: number;
  readonly payload: unknown;
  readonly contentHash: string;
  readonly recordedAt: string;
}

export interface CaptureDraft {
  readonly id: RecordId;
  readonly sha256: string;
  readonly source: OfficialSource;
  readonly capture: CaptureMetadata;
}

export interface ArtefactCaptureRecord extends CaptureDraft {
  readonly contentHash: string;
  readonly recordedAt: string;
}

export interface AuthoritativeRecordStore {
  append(draft: AuthoritativeRecordDraft): AuthoritativeRecord;
  appendMany(drafts: ReadonlyArray<AuthoritativeRecordDraft>): ReadonlyArray<AuthoritativeRecord>;
  appendCapture(draft: CaptureDraft): ArtefactCaptureRecord;
  readById(id: string): AuthoritativeRecord | null;
  listByKind(kind: string): ReadonlyArray<AuthoritativeRecord>;
  readCaptureById(id: string): ArtefactCaptureRecord | null;
  listCaptures(): ReadonlyArray<ArtefactCaptureRecord>;
  close(): void;
}

interface RecordRow {
  id: string;
  kind: string;
  schema_version: number;
  payload: string;
  content_hash: string;
  recorded_at: string;
}

interface CaptureRow {
  id: string;
  sha256: string;
  content_hash: string;
  source_json: string;
  capture_json: string;
  recorded_at: string;
}

function captureContentHash(draft: CaptureDraft): string {
  return sha256Hex(
    canonicalJson({
      sha256: draft.sha256,
      source: draft.source,
      capture: draft.capture,
    }),
  );
}

export class SqliteLocalStore implements AuthoritativeRecordStore {
  private readonly db: DatabaseSync;

  constructor(databasePath: string) {
    migrateDatabase(databasePath);
    this.db = new DatabaseSync(databasePath);
  }

  private transaction<T>(operation: (recordedAt: string) => T): T {
    const recordedAt = new Date().toISOString();
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = operation(recordedAt);
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  private insertRecord(draft: AuthoritativeRecordDraft, recordedAt: string): AuthoritativeRecord {
    const payloadJson = JSON.stringify(draft.payload) ?? 'null';
    const contentHash = sha256Hex(canonicalJson(draft.payload));
    this.db
      .prepare(
        `INSERT INTO records (id, kind, schema_version, payload, content_hash, recorded_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(draft.id, draft.kind, draft.schemaVersion, payloadJson, contentHash, recordedAt);
    return {
      id: draft.id,
      kind: draft.kind,
      schemaVersion: draft.schemaVersion,
      payload: draft.payload,
      contentHash,
      recordedAt,
    };
  }

  private insertCapture(draft: CaptureDraft, recordedAt: string): ArtefactCaptureRecord {
    const contentHash = captureContentHash(draft);
    this.db
      .prepare(
        `INSERT INTO source_captures (id, sha256, content_hash, source_json, capture_json, recorded_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        draft.id,
        draft.sha256,
        contentHash,
        JSON.stringify(draft.source),
        JSON.stringify(draft.capture),
        recordedAt,
      );
    return { ...draft, contentHash, recordedAt };
  }

  append(draft: AuthoritativeRecordDraft): AuthoritativeRecord {
    return this.transaction((recordedAt) => this.insertRecord(draft, recordedAt));
  }

  appendMany(drafts: ReadonlyArray<AuthoritativeRecordDraft>): ReadonlyArray<AuthoritativeRecord> {
    if (drafts.length === 0) {
      return [];
    }
    return this.transaction((recordedAt) =>
      drafts.map((draft) => this.insertRecord(draft, recordedAt)),
    );
  }

  appendCapture(draft: CaptureDraft): ArtefactCaptureRecord {
    return this.transaction((recordedAt) => this.insertCapture(draft, recordedAt));
  }

  private rowToRecord(row: RecordRow): AuthoritativeRecord {
    const payload = JSON.parse(row.payload) as unknown;
    if (sha256Hex(canonicalJson(payload)) !== row.content_hash) {
      throw new Error(`Stored record content hash mismatch: ${row.id}`);
    }
    return {
      id: createRecordId(row.id),
      kind: row.kind,
      schemaVersion: row.schema_version,
      payload,
      contentHash: row.content_hash,
      recordedAt: row.recorded_at,
    };
  }

  private rowToCapture(row: CaptureRow): ArtefactCaptureRecord {
    const source = JSON.parse(row.source_json) as OfficialSource;
    const capture = JSON.parse(row.capture_json) as CaptureMetadata;
    const draft: CaptureDraft = {
      id: createRecordId(row.id),
      sha256: row.sha256,
      source,
      capture,
    };
    if (captureContentHash(draft) !== row.content_hash) {
      throw new Error(`Stored capture content hash mismatch: ${row.id}`);
    }
    return { ...draft, contentHash: row.content_hash, recordedAt: row.recorded_at };
  }

  readById(id: string): AuthoritativeRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, kind, schema_version, payload, content_hash, recorded_at
         FROM records WHERE id = ?`,
      )
      .get(id) as RecordRow | undefined;
    return row ? this.rowToRecord(row) : null;
  }

  listByKind(kind: string): ReadonlyArray<AuthoritativeRecord> {
    const rows = this.db
      .prepare(
        `SELECT id, kind, schema_version, payload, content_hash, recorded_at
         FROM records WHERE kind = ? ORDER BY rowid ASC`,
      )
      .all(kind) as unknown as RecordRow[];
    return rows.map((row) => this.rowToRecord(row));
  }

  readCaptureById(id: string): ArtefactCaptureRecord | null {
    const row = this.db
      .prepare(
        `SELECT id, sha256, content_hash, source_json, capture_json, recorded_at
         FROM source_captures WHERE id = ?`,
      )
      .get(id) as CaptureRow | undefined;
    return row ? this.rowToCapture(row) : null;
  }

  listCaptures(): ReadonlyArray<ArtefactCaptureRecord> {
    const rows = this.db
      .prepare(
        `SELECT id, sha256, content_hash, source_json, capture_json, recorded_at
         FROM source_captures ORDER BY rowid ASC`,
      )
      .all() as unknown as CaptureRow[];
    return rows.map((row) => this.rowToCapture(row));
  }

  close(): void {
    this.db.close();
  }
}

export function openLocalStore(dataDir: string): SqliteLocalStore {
  return new SqliteLocalStore(resolveDatabasePath(dataDir));
}
