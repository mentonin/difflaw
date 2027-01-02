import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { createFileArtefactStore, openLocalStore } from '@difflaw/store';
import {
  createLegalInstrumentId,
  createProvisionId,
  createRecordId,
  createTextVersionId,
  RECORD_KINDS,
} from '../../core/src/index.js';
import { createBrazilAdapter } from '../../adapters/brazil/src/index.js';
import { createIntakeService } from '../../intake/src/index.js';
import { createLocalClient } from '../src/index.js';

const FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../tests/fixtures/br-synthetic-constitution',
);

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'difflaw-client-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function seedDataDir(dataDir: string): void {
  let counter = 0;
  const next = () => {
    counter += 1;
    return `00000000-0000-7000-8000-${String(counter).padStart(12, '0')}`;
  };
  const store = openLocalStore(dataDir);
  try {
    const intake = createIntakeService({
      store,
      artefacts: createFileArtefactStore(join(dataDir, 'artefacts')),
      adapter: createBrazilAdapter(),
      ids: {
        legalInstrumentId: () => createLegalInstrumentId(next()),
        provisionId: () => createProvisionId(next()),
        textVersionId: () => createTextVersionId(next()),
        recordId: () => createRecordId(next()),
      },
    });
    const captured = intake.capture(resolve(FIXTURE_DIR, 'capture.json'));
    const validated = intake.validate(captured.captureId);
    expect(validated.findingCounts.error).toBe(0);
    intake.append(captured.captureId);
  } finally {
    store.close();
  }
}

describe('in-process local DifflawClient', () => {
  it('maps a Point-in-time reading into a derived, non-authoritative client DTO', async () => {
    const dataDir = join(makeTempDir(), 'data');
    seedDataDir(dataDir);
    const client = createLocalClient({ dataDir });
    try {
      const result = await client.readPointInTime({
        selection: 'Constituição Sintética de 2026',
        queryPosition: '2026-01-20',
      });
      expect(result.derived).toEqual({ kind: 'point-in-time-view', nonAuthoritative: true });
      expect(result.status).toEqual({ kind: 'in_force', message: null });
      expect(result.selection.renderedCitation).toBe('Constituição Sintética de 2026');
      expect(result.queryPosition.expandedBoundary).toBe('2026-01-20T00:00:00-03:00');
      expect(result.queryPosition.assumptions[0]?.ruleId).toBe('T-BR-09');
      expect(result.coverage).toEqual({ status: 'no_gaps_declared' });
      expect(result.provenance).toEqual({
        officialSourceCount: 1,
        assumptionCount: 1,
        pinnedInputsRecorded: true,
      });
      const chapter = result.provisions[0];
      expect(chapter?.renderedCitation).toBe('capítulo I da Constituição Sintética de 2026');
      expect(chapter?.blocks[0]).toEqual({
        kind: 'heading',
        text: 'DOS PRINCÍPIOS FUNDAMENTAIS',
      });
      expect(chapter?.children.map((child) => child.renderedCitation)).toContain(
        'capítulo I, art. 3º da Constituição Sintética de 2026',
      );
      const article3 = chapter?.children[2];
      expect(article3?.blocks.map((block) => block.kind)).toEqual([
        'paragraph',
        'quote',
        'table',
        'note',
      ]);
    } finally {
      client.close();
    }
  });

  it('resolves alias selection and --provision into pass-through scope DTOs', async () => {
    const dataDir = join(makeTempDir(), 'data');
    seedDataDir(dataDir);
    const client = createLocalClient({ dataDir });
    try {
      const result = await client.readPointInTime({
        selection: 'CS/2026',
        provision: 'art. 2º',
        queryPosition: '2026-01-20',
      });
      expect(result.selection).toEqual({
        citationLabel: 'Constituição Sintética de 2026',
        renderedCitation: 'Constituição Sintética de 2026',
        rawSelection: 'CS/2026',
        rawProvision: 'art. 2º',
        scope: {
          kind: 'provision-subtree',
          renderedCitation: 'capítulo I, art. 2º',
        },
      });
      expect(result.provisions).toHaveLength(1);
      expect(result.provisions[0]?.renderedCitation).toBe(
        'capítulo I, art. 2º da Constituição Sintética de 2026',
      );
      expect(result.provisions[0]?.state).toBe('in_force');
      expect(result.references).toHaveLength(2);
      expect(result.references[0]).toMatchObject({
        rawCitationText: 'CS/2026',
        targetKind: 'instrument',
        resolutionState: 'resolved',
        parseProvenance: { adapterId: 'br', adapterVersion: '0.1.0' },
      });
      expect(result.references[0]?.parseProvenance.ruleIds.length).toBeGreaterThan(0);
      expect(result.references[1]).toMatchObject({
        rawCitationText: 'art. 2º',
        targetKind: 'provision',
        resolutionState: 'resolved',
      });
      expect(result.references[1]?.resolutionProvenance?.adapter).toMatchObject({
        adapterId: 'br',
        adapterVersion: '0.1.0',
      });
      expect(result.references[1]?.resolutionProvenance?.adapter.ruleIds).toContain('S-BR-33');
      expect(result.provisions[0]?.children.map((child) => child.renderedCitation)).toEqual([
        'capítulo I, art. 2º, inciso I da Constituição Sintética de 2026',
        'capítulo I, art. 2º, inciso II da Constituição Sintética de 2026',
      ]);
      await expect(
        client.readPointInTime({
          selection: 'Constituição Sintética de 2026',
          provision: 'art. 1º',
          queryPosition: '2026-01-20',
        }),
      ).rejects.toThrow(/Ambiguous provision selection "art\. 1º": matches 2 Provisions/);
    } finally {
      client.close();
    }
  });

  it('returns not-yet-commenced before Commencement and throws for an unknown selection', async () => {
    const dataDir = join(makeTempDir(), 'data');
    seedDataDir(dataDir);
    const client = createLocalClient({ dataDir });
    try {
      const before = await client.readPointInTime({
        selection: 'Constituição Sintética de 2026',
        queryPosition: '2026-01-19',
      });
      expect(before.status).toEqual({
        kind: 'not_yet_commenced',
        message: 'not yet commenced; no text in force at this Query position',
      });
      expect(before.provisions).toEqual([]);

      await expect(
        client.readPointInTime({
          selection: 'Constituição Inexistente',
          queryPosition: '2026-01-20',
        }),
      ).rejects.toThrow(/No ingested Legal instrument matches selection/);
    } finally {
      client.close();
    }
  });

  it('reading does not append records or captures to authoritative storage', async () => {
    const dataDir = join(makeTempDir(), 'data');
    seedDataDir(dataDir);
    const readStore = openLocalStore(dataDir);
    const beforeRecords = [
      readStore.listByKind(RECORD_KINDS.legalInstrument).length,
      readStore.listByKind(RECORD_KINDS.textVersion).length,
      readStore.listByKind(RECORD_KINDS.coverageDeclaration).length,
      readStore.listCaptures().length,
    ];
    readStore.close();

    const client = createLocalClient({ dataDir });
    try {
      await client.readPointInTime({
        selection: 'Constituição Sintética de 2026',
        queryPosition: '2026-01-20',
      });
    } finally {
      client.close();
    }

    const afterStore = openLocalStore(dataDir);
    try {
      expect([
        afterStore.listByKind(RECORD_KINDS.legalInstrument).length,
        afterStore.listByKind(RECORD_KINDS.textVersion).length,
        afterStore.listByKind(RECORD_KINDS.coverageDeclaration).length,
        afterStore.listCaptures().length,
      ]).toEqual(beforeRecords);
    } finally {
      afterStore.close();
    }
  });
});
