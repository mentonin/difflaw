import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createLegalInstrumentId,
  createProvisionId,
  createRecordId,
  createTextVersionId,
  RECORD_KINDS,
} from '@difflaw/core';
import { createBrazilAdapter } from '../../adapters/brazil/src/index.js';
import {
  createFileArtefactStore,
  openLocalStore,
  sha256Hex,
  type AuthoritativeRecordStore,
} from '@difflaw/store';
import { createIntakeService } from '../src/index.js';

const FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../tests/fixtures/br-synthetic-constitution',
);

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'difflaw-intake-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function deterministicIds() {
  let counter = 0;
  const next = () => {
    counter += 1;
    return `00000000-0000-7000-8000-${String(counter).padStart(12, '0')}`;
  };
  return {
    legalInstrumentId: () => createLegalInstrumentId(next()),
    provisionId: () => createProvisionId(next()),
    textVersionId: () => createTextVersionId(next()),
    recordId: () => createRecordId(next()),
  };
}

function setup() {
  const dataDir = join(makeTempDir(), 'data');
  const store = openLocalStore(dataDir);
  const artefacts = createFileArtefactStore(join(dataDir, 'artefacts'));
  const intake = createIntakeService({
    store,
    artefacts,
    adapter: createBrazilAdapter(),
    ids: deterministicIds(),
  });
  return { dataDir, store, artefacts, intake };
}

describe('fixture intake', () => {
  it('ingests the checked-in fixture into the artefact store and append-only record store', () => {
    const { store, artefacts, intake } = setup();
    try {
      const result = intake.ingestFixtureDirectory(FIXTURE_DIR);
      expect(result.alreadyIngested).toBe(false);
      expect(result.instrumentCitationLabel).toBe('Constituição Sintética de 2026');
      expect(result.appendedRecordCounts).toEqual({
        legal_instrument: 1,
        text_version: 1,
        coverage_declaration: 1,
      });

      const instruments = store.listByKind(RECORD_KINDS.legalInstrument);
      const textVersions = store.listByKind(RECORD_KINDS.textVersion);
      const coverages = store.listByKind(RECORD_KINDS.coverageDeclaration);
      expect(instruments).toHaveLength(1);
      expect(textVersions).toHaveLength(1);
      expect(coverages).toHaveLength(1);
      for (const record of [...instruments, ...textVersions, ...coverages]) {
        expect(record.schemaVersion).toBe(1);
        expect(record.contentHash).toMatch(/^[0-9a-f]{64}$/);
        expect(record.recordedAt).toBeTruthy();
        expect(record.payload).toBeTruthy();
      }

      const firstTextVersion = textVersions[0];
      expect(firstTextVersion).toBeTruthy();
      const provenance = (firstTextVersion?.payload as { provenance: unknown } | undefined)
        ?.provenance;
      expect(provenance).toBeTruthy();
      expect(store.listCaptures()).toHaveLength(1);
      expect(store.listCaptures()[0]?.adapter.adapterId).toBe('br');

      const rawBytes = new Uint8Array(readFileSync(join(FIXTURE_DIR, 'source.html')));
      const captureSha = store.listCaptures()[0]?.sha256 as string;
      expect(artefacts.has(captureSha)).toBe(true);
      expect(artefacts.read(captureSha)).toEqual(rawBytes);
    } finally {
      store.close();
    }
  });

  it('is idempotent for identical fixture bytes, adapter version, and coverage', () => {
    const { store, intake } = setup();
    try {
      const first = intake.ingestFixtureDirectory(FIXTURE_DIR);
      const second = intake.ingestFixtureDirectory(FIXTURE_DIR);
      expect(second.alreadyIngested).toBe(true);
      expect(second.appendedRecordCounts).toEqual({
        legal_instrument: 0,
        text_version: 0,
        coverage_declaration: 0,
      });
      expect(second.legalInstrumentId).toBe(first.legalInstrumentId);
      expect(second.textVersionId).toBe(first.textVersionId);
      expect(second.legalInstrumentRecordId).toBe(first.legalInstrumentRecordId);
      expect(second.captureId).toBe(first.captureId);
      expect(store.listByKind(RECORD_KINDS.legalInstrument)).toHaveLength(1);
      expect(store.listByKind(RECORD_KINDS.textVersion)).toHaveLength(1);
      expect(store.listByKind(RECORD_KINDS.coverageDeclaration)).toHaveLength(1);
      expect(store.listCaptures()).toHaveLength(1);
    } finally {
      store.close();
    }
  });

  it('rejects an invalid fixture without appending authoritative records or captures', () => {
    const { store, artefacts, intake } = setup();
    try {
      const invalidDir = join(makeTempDir(), 'fixture');
      cpSync(FIXTURE_DIR, invalidDir, { recursive: true });
      writeFileSync(join(invalidDir, 'source.html'), '<html>tampered bytes</html>');
      expect(() => intake.ingestFixtureDirectory(invalidDir)).toThrow(/SHA-256 mismatch/);
      expect(store.listByKind(RECORD_KINDS.legalInstrument)).toEqual([]);
      expect(store.listByKind(RECORD_KINDS.textVersion)).toEqual([]);
      expect(store.listByKind(RECORD_KINDS.coverageDeclaration)).toEqual([]);
      expect(store.listCaptures()).toEqual([]);
      expect(artefacts.has('0'.repeat(64))).toBe(false);
    } finally {
      store.close();
    }
  });

  it('rejects an unrecognised artefact even when its checksum matches the manifest', () => {
    const { store, artefacts, intake } = setup();
    try {
      const fixtureDir = join(makeTempDir(), 'fixture');
      cpSync(FIXTURE_DIR, fixtureDir, { recursive: true });
      const unsupportedHtml = '<!DOCTYPE html><html lang="pt-BR"><body>not an act</body></html>';
      writeFileSync(join(fixtureDir, 'source.html'), unsupportedHtml);
      const manifest = JSON.parse(readFileSync(join(fixtureDir, 'capture.json'), 'utf8')) as {
        capture: { sha256: string };
      };
      manifest.capture.sha256 = sha256Hex(unsupportedHtml);
      writeFileSync(join(fixtureDir, 'capture.json'), JSON.stringify(manifest));

      expect(() => intake.ingestFixtureDirectory(fixtureDir)).toThrow(/not recognised/);
      expect(store.listByKind(RECORD_KINDS.legalInstrument)).toEqual([]);
      expect(store.listCaptures()).toEqual([]);
      expect(artefacts.has(manifest.capture.sha256)).toBe(false);
    } finally {
      store.close();
    }
  });

  it('rejects classification or temporal metadata that disagrees with extraction', () => {
    const { store, artefacts, intake } = setup();
    try {
      const manifestSource = JSON.parse(
        readFileSync(join(FIXTURE_DIR, 'capture.json'), 'utf8'),
      ) as {
        capture: { sha256: string };
        classification: { editorialStatusLocal: string; coreStatus: string };
        temporal: { enactment: string; publication: string; commencement: string };
      };

      const classificationDir = join(makeTempDir(), 'classification-fixture');
      cpSync(FIXTURE_DIR, classificationDir, { recursive: true });
      manifestSource.classification.coreStatus = 'official_compiled_text';
      writeFileSync(join(classificationDir, 'capture.json'), JSON.stringify(manifestSource));
      expect(() => intake.ingestFixtureDirectory(classificationDir)).toThrow(
        /classification metadata disagrees/,
      );

      const temporalDir = join(makeTempDir(), 'temporal-fixture');
      cpSync(FIXTURE_DIR, temporalDir, { recursive: true });
      const temporalManifest = JSON.parse(
        readFileSync(join(FIXTURE_DIR, 'capture.json'), 'utf8'),
      ) as typeof manifestSource;
      temporalManifest.temporal.commencement = '2026-01-21';
      writeFileSync(join(temporalDir, 'capture.json'), JSON.stringify(temporalManifest));
      expect(() => intake.ingestFixtureDirectory(temporalDir)).toThrow(/temporal metadata/);

      expect(store.listByKind(RECORD_KINDS.legalInstrument)).toEqual([]);
      expect(store.listCaptures()).toEqual([]);
      expect(artefacts.has(manifestSource.capture.sha256)).toBe(false);
    } finally {
      store.close();
    }
  });

  it('removes a newly written artefact if the authoritative append fails', () => {
    const dataDir = join(makeTempDir(), 'data');
    const artefacts = createFileArtefactStore(join(dataDir, 'artefacts'));
    const failingStore = {
      listByKind: () => [],
      listCaptures: () => [],
      appendCaptureAndRecords: () => {
        throw new Error('simulated store failure');
      },
    } as unknown as AuthoritativeRecordStore;
    const intake = createIntakeService({
      store: failingStore,
      artefacts,
      adapter: createBrazilAdapter(),
      ids: deterministicIds(),
    });
    const manifest = JSON.parse(readFileSync(join(FIXTURE_DIR, 'capture.json'), 'utf8')) as {
      capture: { sha256: string };
    };
    expect(() => intake.ingestFixtureDirectory(FIXTURE_DIR)).toThrow(/simulated store failure/);
    expect(artefacts.has(manifest.capture.sha256)).toBe(false);
  });
});
