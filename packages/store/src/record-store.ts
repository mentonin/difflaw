import { DatabaseSync } from 'node:sqlite';
import {
  canonicalJson,
  createRecordId,
  type AdapterProvenance,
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
  readonly adapter: AdapterProvenance;
}

export interface ArtefactCaptureRecord extends CaptureDraft {
  readonly recordedAt: string;
}

export interface AuthoritativeRecordStore {
  append(draft: AuthoritativeRecordDraft): AuthoritativeRecord;
  appendCaptureAndRecords(
    capture: CaptureDraft,
    drafts: ReadonlyArray<AuthoritativeRecordDraft>,
  ): {
    readonly capture: ArtefactCaptureRecord;
    readonly records: ReadonlyArray<AuthoritativeRecord>;
  };
  readById(id: string): AuthoritativeRecord | null;
  listByKind(kind: string): ReadonlyArray<AuthoritativeRecord>;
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
  source_json: string;
  capture_json: string;
  adapter_json: string;
  recorded_at: string;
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
    this.db
      .prepare(
        `INSERT INTO artefact_captures (id, sha256, source_json, capture_json, adapter_json, recorded_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        draft.id,
        draft.sha256,
        JSON.stringify(draft.source),
        JSON.stringify(draft.capture),
        JSON.stringify(draft.adapter),
        recordedAt,
      );
    return { ...draft, recordedAt };
  }

  append(draft: AuthoritativeRecordDraft): AuthoritativeRecord {
    return this.transaction((recordedAt) => this.insertRecord(draft, recordedAt));
  }

  appendCaptureAndRecords(
    capture: CaptureDraft,
    drafts: ReadonlyArray<AuthoritativeRecordDraft>,
  ): {
    readonly capture: ArtefactCaptureRecord;
    readonly records: ReadonlyArray<AuthoritativeRecord>;
  } {
    return this.transaction((recordedAt) => ({
      capture: this.insertCapture(capture, recordedAt),
      records: drafts.map((draft) => this.insertRecord(draft, recordedAt)),
    }));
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

  listCaptures(): ReadonlyArray<ArtefactCaptureRecord> {
    const rows = this.db
      .prepare(
        `SELECT id, sha256, source_json, capture_json, adapter_json, recorded_at
         FROM artefact_captures ORDER BY rowid ASC`,
      )
      .all() as unknown as CaptureRow[];
    return rows.map((row) => ({
      id: createRecordId(row.id),
      sha256: row.sha256,
      source: JSON.parse(row.source_json) as OfficialSource,
      capture: JSON.parse(row.capture_json) as CaptureMetadata,
      adapter: JSON.parse(row.adapter_json) as AdapterProvenance,
      recordedAt: row.recorded_at,
    }));
  }

  close(): void {
    this.db.close();
  }
}

export function openLocalStore(dataDir: string): SqliteLocalStore {
  return new SqliteLocalStore(resolveDatabasePath(dataDir));
}
