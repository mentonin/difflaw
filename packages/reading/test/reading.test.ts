import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  createAdapterRegistry,
  parseIsoDateOnly,
  type SourceArtefactSnapshot,
} from '@difflaw/adapter-contract';
import {
  createCaptureMetadata,
  createLegalInstrumentId,
  createProvisionId,
  createRecordId,
  createTextVersionId,
  RECORD_KINDS,
  RECORD_SCHEMA_VERSION,
} from '@difflaw/core';
import { createBrazilAdapter } from '../../adapters/brazil/src/index.js';
import { createPointInTimeReader, type RecordEnvelope } from '../src/index.js';

const FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../tests/fixtures/br-synthetic-constitution',
);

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

function fixtureRecords(): RecordEnvelope[] {
  const adapter = createBrazilAdapter();
  const bytes = new Uint8Array(readFileSync(resolve(FIXTURE_DIR, 'source.html')));
  const manifest = JSON.parse(readFileSync(resolve(FIXTURE_DIR, 'capture.json'), 'utf8')) as {
    source: {
      id: string;
      name: string;
      issuingBody: string;
      publicationReference: string;
      publicationDate: string;
      edition: string;
      section: string;
      page: string;
    };
    capture: {
      retrievedAt: string;
      sourceUrl: string;
      mediaType: string;
      sha256: string;
    };
  };
  const snapshot: SourceArtefactSnapshot = {
    bytes,
    sha256: manifest.capture.sha256,
    mediaType: manifest.capture.mediaType,
    source: {
      ...manifest.source,
      publicationDate: parseIsoDateOnly(manifest.source.publicationDate),
    },
    capture: createCaptureMetadata({
      retrievedAt: manifest.capture.retrievedAt,
      sourceUrl: manifest.capture.sourceUrl,
      mediaType: manifest.capture.mediaType,
      artefactSha256: manifest.capture.sha256,
    }),
  };
  const extracted = adapter.extractTextVersion(snapshot, { ids: deterministicIds() });
  const coverage = {
    legalInstrumentIds: [extracted.legalInstrument.id],
    legalTimeRange: { kind: 'all-time' as const },
    declaredGaps: [],
    provenance: extracted.textVersion.provenance,
  };
  return [
    {
      id: 'record-instrument',
      kind: RECORD_KINDS.legalInstrument,
      schemaVersion: RECORD_SCHEMA_VERSION,
      payload: extracted.legalInstrument,
      contentHash: 'a'.repeat(64),
      recordedAt: '2026-01-15T12:00:00.000Z',
    },
    {
      id: 'record-text-version',
      kind: RECORD_KINDS.textVersion,
      schemaVersion: RECORD_SCHEMA_VERSION,
      payload: extracted.textVersion,
      contentHash: 'b'.repeat(64),
      recordedAt: '2026-01-15T12:00:00.000Z',
    },
    {
      id: 'record-coverage',
      kind: RECORD_KINDS.coverageDeclaration,
      schemaVersion: RECORD_SCHEMA_VERSION,
      payload: coverage,
      contentHash: 'c'.repeat(64),
      recordedAt: '2026-01-15T12:00:00.000Z',
    },
  ];
}

describe('Point-in-time reading service', () => {
  const adapter = createBrazilAdapter();
  const adapters = createAdapterRegistry([adapter]);
  const records = fixtureRecords();
  const reader = createPointInTimeReader({
    records: { listByKind: (kind) => records.filter((record) => record.kind === kind) },
    adapters,
  });

  it('assembles a derived Point-in-time view at/after Commencement with rendered Citations', () => {
    const reading = reader.readPointInTime({
      selection: 'Constituição Sintética de 2026',
      queryPosition: '2026-01-20',
    });
    expect(reading.status).toBe('in_force');
    expect(reading.statusMessage).toBeNull();
    expect(reading.selection).toEqual({
      citationLabel: 'Constituição Sintética de 2026',
      renderedCitation: 'Constituição Sintética de 2026',
      scope: 'whole-instrument',
    });
    expect(reading.queryPosition.assumptions).toHaveLength(1);
    expect(reading.queryPosition.assumptions[0]?.ruleId).toBe('T-BR-09');
    expect(reading.queryPosition.expandedBoundary).toBe('2026-01-20T00:00:00-03:00');
    expect(reading.coverage).toEqual({ status: 'no_gaps_declared' });
    expect(reading.provenance).toEqual({
      officialSourceCount: 1,
      assumptionCount: 1,
      pinnedInputsRecorded: true,
    });
    expect(reading.provisions).toHaveLength(2);
    expect(reading.provisions[0]?.citation).toBe('capítulo I da Constituição Sintética de 2026');
    expect(reading.provisions[0]?.children[0]?.citation).toBe(
      'capítulo I, art. 1º da Constituição Sintética de 2026',
    );
    expect(reading.provisions[0]?.children[2]?.blocks.map((block) => block.kind)).toEqual([
      'paragraph',
      'quote',
      'table',
      'note',
    ]);
    expect(reading.provisions[1]?.citation).toBe('Anexo I da Constituição Sintética de 2026');
  });

  it('returns an explicit not-yet-commenced view with no content before Commencement', () => {
    const reading = reader.readPointInTime({
      selection: 'Constituição Sintética de 2026',
      queryPosition: '2026-01-19',
    });
    expect(reading.status).toBe('not_yet_commenced');
    expect(reading.statusMessage).toBe(
      'not yet commenced; no text in force at this Query position',
    );
    expect(reading.provisions).toEqual([]);
    expect(reading.queryPosition.assumptions).toHaveLength(1);
  });

  it('rejects an unknown selection and an invalid Query position date', () => {
    expect(() =>
      reader.readPointInTime({
        selection: 'Constituição Inexistente',
        queryPosition: '2026-01-20',
      }),
    ).toThrow(/No ingested Legal instrument matches selection/);
    expect(() =>
      reader.readPointInTime({
        selection: 'Constituição Sintética de 2026',
        queryPosition: '2026-02-30',
      }),
    ).toThrow(/Invalid Gregorian calendar date/);
  });
});
