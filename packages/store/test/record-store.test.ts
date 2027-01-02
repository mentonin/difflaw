import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createCaptureMetadata,
  createOfficialSource,
  createRecordId,
  RECORD_SCHEMA_VERSION,
} from '@difflaw/core';
import { createFileArtefactStore, openLocalStore, sha256Hex } from '../src/index.js';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'difflaw-records-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function captureDraft(id: string, sha256: string) {
  return {
    id: createRecordId(id),
    sha256,
    source: createOfficialSource({
      id: 'source-1',
      name: 'Diário Oficial Sintético',
      issuingBody: 'Imprensa Nacional Sintética',
      publicationReference: 'Edição 001',
    }),
    capture: createCaptureMetadata({
      retrievedAt: '2026-01-15T12:00:00.000Z',
      origin: 'https://synthetic.invalid/dou/001',
      mediaType: 'text/html',
      artefactSha256: sha256,
      extractionTooling: { name: 'difflaw-html-extractor', version: '0.1.0' },
    }),
  };
}

describe('append-only authoritative record store', () => {
  it('auto-migrates, appends records with schema version and content hash, and reads them back', () => {
    const dataDir = join(makeTempDir(), 'data');
    const store = openLocalStore(dataDir);
    try {
      const payload = {
        id: 'instrument-1',
        citationLabel: 'Constituição Sintética de 2026',
        exactText: '  ação\r\n',
      };
      const record = store.append({
        id: createRecordId('record-1'),
        kind: 'legal_instrument',
        schemaVersion: RECORD_SCHEMA_VERSION,
        payload,
      });
      expect(record.contentHash).toMatch(/^[0-9a-f]{64}$/);
      expect(record.recordedAt).toBeTruthy();
      expect(store.readById('record-1')).toEqual(record);
      expect(store.listByKind('legal_instrument')).toEqual([record]);
      expect(store.readById('missing')).toBeNull();
    } finally {
      store.close();
    }
  });

  it('rejects UPDATE and DELETE on authoritative records and captures at the SQLite layer', () => {
    const dataDir = join(makeTempDir(), 'data');
    const store = openLocalStore(dataDir);
    store.append({
      id: createRecordId('record-1'),
      kind: 'text_version',
      schemaVersion: RECORD_SCHEMA_VERSION,
      payload: { id: 'version-1' },
    });
    store.appendCapture(captureDraft('capture-1', 'a'.repeat(64)));
    store.close();

    const db = new DatabaseSync(join(dataDir, 'difflaw.sqlite'));
    try {
      expect(() => db.exec("UPDATE records SET kind = 'changed'")).toThrow(/append-only/);
      expect(() => db.exec('DELETE FROM records')).toThrow(/append-only/);
      expect(() => db.exec('UPDATE source_captures SET sha256 = NULL')).toThrow(/append-only/);
      expect(() => db.exec('DELETE FROM source_captures')).toThrow(/append-only/);
      expect(() =>
        db.exec(
          "INSERT INTO records (id, kind, schema_version, payload, content_hash, recorded_at) VALUES ('x', '', 0, '{}', 'h', 't')",
        ),
      ).toThrow();
    } finally {
      db.close();
    }
  });

  it('verifies capture content hashes on read', () => {
    const dataDir = join(makeTempDir(), 'data');
    const store = openLocalStore(dataDir);
    const capture = store.appendCapture(captureDraft('capture-1', 'a'.repeat(64)));
    expect(capture.contentHash).toMatch(/^[0-9a-f]{64}$/);
    expect(store.readCaptureById('capture-1')).toEqual(capture);
    store.close();

    const db = new DatabaseSync(join(dataDir, 'difflaw.sqlite'));
    try {
      db.exec('DROP TRIGGER source_captures_reject_update');
      db.exec("UPDATE source_captures SET capture_json = '{}'");
    } finally {
      db.close();
    }
    const reopened = openLocalStore(dataDir);
    try {
      expect(() => reopened.readCaptureById('capture-1')).toThrow(/content hash mismatch/);
    } finally {
      reopened.close();
    }
  });

  it('rolls back multi-record appends atomically when a record fails', () => {
    const dataDir = join(makeTempDir(), 'data');
    const store = openLocalStore(dataDir);
    try {
      expect(() =>
        store.appendMany([
          {
            id: createRecordId('record-1'),
            kind: 'legal_instrument',
            schemaVersion: RECORD_SCHEMA_VERSION,
            payload: { id: 'instrument-1' },
          },
          {
            id: createRecordId('record-1'),
            kind: 'text_version',
            schemaVersion: RECORD_SCHEMA_VERSION,
            payload: { id: 'version-1' },
          },
        ]),
      ).toThrow();
      expect(store.listByKind('legal_instrument')).toEqual([]);
      expect(store.listByKind('text_version')).toEqual([]);
    } finally {
      store.close();
    }
  });

  it('verifies record payload content hashes on read', () => {
    const dataDir = join(makeTempDir(), 'data');
    const store = openLocalStore(dataDir);
    store.append({
      id: createRecordId('record-1'),
      kind: 'text_version',
      schemaVersion: RECORD_SCHEMA_VERSION,
      payload: { id: 'version-1', text: 'original' },
    });
    store.close();

    const db = new DatabaseSync(join(dataDir, 'difflaw.sqlite'));
    try {
      db.exec('DROP TRIGGER records_reject_update');
      db.exec('UPDATE records SET payload = \'{"id":"version-1","text":"tampered"}\'');
    } finally {
      db.close();
    }
    const reopened = openLocalStore(dataDir);
    try {
      expect(() => reopened.readById('record-1')).toThrow(/content hash mismatch/);
    } finally {
      reopened.close();
    }
  });

  it('stores raw artefact bytes intact in a content-addressed directory', () => {
    const dataDir = join(makeTempDir(), 'data');
    const artefacts = createFileArtefactStore(join(dataDir, 'artefacts'));
    const bytes = new TextEncoder().encode('conteúdo exato\r\n ação');
    const sha256 = sha256Hex(bytes);

    artefacts.put(sha256, bytes);
    expect(artefacts.has(sha256)).toBe(true);
    expect(artefacts.pathFor(sha256)).toBe(join(dataDir, 'artefacts', sha256));
    expect(existsSync(artefacts.pathFor(sha256))).toBe(true);
    expect(new Uint8Array(readFileSync(artefacts.pathFor(sha256)))).toEqual(bytes);
    expect(artefacts.read(sha256)).toEqual(bytes);

    artefacts.put(sha256, bytes);
    expect(() => artefacts.put(sha256, new TextEncoder().encode('different'))).toThrow(
      /does not match expected|different bytes/,
    );
    expect(() => artefacts.put('../bad', bytes)).toThrow(/SHA-256/);
  });
});
