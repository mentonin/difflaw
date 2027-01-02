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
  createAdapterProvenance,
  createCalendarDate,
  createCaptureMetadata,
  createCoverageDeclaration,
  createEditorialStatus,
  createLegalInstrument,
  createLegalInstrumentId,
  createOfficialSource,
  createParagraphBlock,
  createProvision,
  createProvisionId,
  createProvenance,
  createRecordId,
  createTemporalAssertion,
  createTextVersion,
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
      origin: string;
      mediaType: string;
      sha256: string;
      extractionTooling: { name: string; version: string };
      authenticityNotes?: ReadonlyArray<string>;
      ocrNotes?: ReadonlyArray<string>;
      accessWarnings?: ReadonlyArray<string>;
    };
    declaredAliases?: ReadonlyArray<string>;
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
      origin: manifest.capture.origin,
      mediaType: manifest.capture.mediaType,
      artefactSha256: manifest.capture.sha256,
      extractionTooling: manifest.capture.extractionTooling,
      authenticityNotes: manifest.capture.authenticityNotes ?? [],
      ocrNotes: manifest.capture.ocrNotes ?? [],
      accessWarnings: manifest.capture.accessWarnings ?? [],
      declaredAliases: manifest.declaredAliases ?? [],
    }),
  };
  const extraction = adapter.extractTextVersion(snapshot, { ids: deterministicIds() });
  const extracted = extraction.candidate;
  if (!extracted?.legalInstrument) {
    throw new Error('Fixture extraction did not produce a legal instrument');
  }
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
      rawSelection: 'Constituição Sintética de 2026',
      rawProvision: null,
      scope: {
        kind: 'whole-instrument',
        renderedCitation: 'Constituição Sintética de 2026',
      },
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

  it('resolves an alias selection while preserving raw selection input', () => {
    const reading = reader.readPointInTime({
      selection: 'CS/2026',
      queryPosition: '2026-01-20',
    });
    expect(reading.selection).toMatchObject({
      citationLabel: 'Constituição Sintética de 2026',
      renderedCitation: 'Constituição Sintética de 2026',
      rawSelection: 'CS/2026',
      rawProvision: null,
      scope: {
        kind: 'whole-instrument',
        renderedCitation: 'Constituição Sintética de 2026',
      },
    });
    expect(reading.provisions).toHaveLength(2);
    expect(reading.references[0]).toMatchObject({
      rawCitationText: 'CS/2026',
      resolutionState: 'resolved',
    });
  });

  it('selects a Provision subtree from a full citation or --provision and narrows ranges', () => {
    const fullCitation = reader.readPointInTime({
      selection: 'art. 2º da Constituição Sintética de 2026',
      queryPosition: '2026-01-20',
    });
    expect(fullCitation.selection.scope).toEqual({
      kind: 'provision-subtree',
      renderedCitation: 'capítulo I, art. 2º',
    });
    expect(fullCitation.selection.rawSelection).toBe('art. 2º da Constituição Sintética de 2026');
    expect(fullCitation.provisions).toHaveLength(1);
    expect(fullCitation.provisions[0]?.citation).toBe(
      'capítulo I, art. 2º da Constituição Sintética de 2026',
    );
    expect(fullCitation.provisions[0]?.children.map((child) => child.citation)).toEqual([
      'capítulo I, art. 2º, inciso I da Constituição Sintética de 2026',
      'capítulo I, art. 2º, inciso II da Constituição Sintética de 2026',
    ]);

    const narrowed = reader.readPointInTime({
      selection: 'CS/2026',
      provision: 'art. 2º',
      queryPosition: '2026-01-20',
    });
    expect(narrowed.selection).toMatchObject({
      rawSelection: 'CS/2026',
      rawProvision: 'art. 2º',
      scope: { kind: 'provision-subtree', renderedCitation: 'capítulo I, art. 2º' },
    });
    expect(narrowed.provisions.map((provision) => provision.citation)).toEqual([
      'capítulo I, art. 2º da Constituição Sintética de 2026',
    ]);

    const qualifiedProvision = reader.readPointInTime({
      selection: 'Constituição Sintética de 2026',
      provision: 'art. 2º da Constituição Sintética de 2026',
      queryPosition: '2026-01-20',
    });
    expect(qualifiedProvision.selection.scope).toEqual({
      kind: 'provision-subtree',
      renderedCitation: 'capítulo I, art. 2º',
    });

    const range = reader.readPointInTime({
      selection: 'Constituição Sintética de 2026',
      provision: 'arts. 1º a 2º',
      queryPosition: '2026-01-20',
    });
    expect(range.selection.scope).toEqual({
      kind: 'provision-range',
      renderedCitation: 'capítulo I, arts. 1º a 2º',
    });
    expect(range.provisions.map((provision) => provision.citation)).toEqual([
      'capítulo I, art. 1º da Constituição Sintética de 2026',
      'capítulo I, art. 2º da Constituição Sintética de 2026',
    ]);
  });

  it('resolves annex context qualifiers and rejects ambiguous, unresolved, or conflicting references', () => {
    const annex = reader.readPointInTime({
      selection: 'Constituição Sintética de 2026',
      provision: 'art. 1º do Anexo I',
      queryPosition: '2026-01-20',
    });
    expect(annex.selection.scope).toEqual({
      kind: 'provision-subtree',
      renderedCitation: 'art. 1º do Anexo I',
    });
    expect(annex.provisions[0]?.citation).toBe(
      'art. 1º do Anexo I da Constituição Sintética de 2026',
    );
    expect(annex.provisions[0]?.blocks).toEqual([
      { kind: 'paragraph', text: 'Este Anexo I integra a Constituição Sintética de 2026.' },
    ]);

    expect(() =>
      reader.readPointInTime({
        selection: 'Constituição Sintética de 2026',
        provision: 'art. 1º',
        queryPosition: '2026-01-20',
      }),
    ).toThrow(/Ambiguous provision selection "art\. 1º": matches 2 Provisions/);

    expect(() =>
      reader.readPointInTime({
        selection: 'Constituição Sintética de 2026',
        provision: 'art. 9º',
        queryPosition: '2026-01-20',
      }),
    ).toThrow(/Unresolved provision selection "art\. 9º"/);

    expect(() =>
      reader.readPointInTime({
        selection: 'Constituição Sintética de 2026',
        provision: 'arts. 1º a 9º',
        queryPosition: '2026-01-20',
      }),
    ).toThrow(/Unresolved provision selection "arts\. 1º a 9º"/);

    expect(() =>
      reader.readPointInTime({
        selection: 'Constituição Sintética de 2026',
        provision: 'art. 1º do ADCT',
        queryPosition: '2026-01-20',
      }),
    ).toThrow(/Unresolved provision selection "art\. 1º do ADCT"/);

    expect(() =>
      reader.readPointInTime({
        selection: 'II',
        queryPosition: '2026-01-20',
      }),
    ).toThrow(/Ambiguous selection "II"/);

    expect(() =>
      reader.readPointInTime({
        selection: 'art. 2º',
        queryPosition: '2026-01-20',
      }),
    ).toThrow(/Provision citation requires an instrument context/);
  });

  it('enforces intersection between a selected subtree and --provision', () => {
    expect(() =>
      reader.readPointInTime({
        selection: 'art. 2º da Constituição Sintética de 2026',
        provision: 'art. 1º do Anexo I',
        queryPosition: '2026-01-20',
      }),
    ).toThrow(/outside selected Provision scope/);

    const nested = reader.readPointInTime({
      selection: 'art. 2º da Constituição Sintética de 2026',
      provision: 'art. 2º, inciso I',
      queryPosition: '2026-01-20',
    });
    expect(nested.selection.scope).toEqual({
      kind: 'provision-subtree',
      renderedCitation: 'capítulo I, art. 2º, inciso I',
    });
    expect(nested.provisions[0]?.citation).toBe(
      'capítulo I, art. 2º, inciso I da Constituição Sintética de 2026',
    );
  });
});

function makeProvenance() {
  return createProvenance({
    officialSources: [
      createOfficialSource({
        id: 'synthetic-dou',
        name: 'Diário Oficial Sintético',
        issuingBody: 'Imprensa Nacional Sintética',
        publicationReference: 'Edição 001',
      }),
    ],
    captures: [
      createCaptureMetadata({
        retrievedAt: '2026-01-15T12:00:00.000Z',
        origin: 'https://synthetic.invalid/dou',
        mediaType: 'text/html',
        artefactSha256: 'a'.repeat(64),
        extractionTooling: { name: 'difflaw-html-extractor', version: '0.1.0' },
      }),
    ],
    adapter: createAdapterProvenance({
      adapterId: 'br',
      adapterVersion: '0.1.0',
      ruleIds: ['S-BR-02'],
    }),
  });
}

function makeEnvelope(id: string, kind: string, payload: unknown): RecordEnvelope {
  return {
    id,
    kind,
    schemaVersion: RECORD_SCHEMA_VERSION,
    payload,
    contentHash: 'c'.repeat(64),
    recordedAt: '2026-01-15T12:00:00.000Z',
  };
}

function makeSyntheticInstrumentRecords(options: {
  readonly instrumentId: string;
  readonly citationLabel: string;
  readonly localKind: string;
  readonly versions: ReadonlyArray<{
    readonly id: string;
    readonly commencementYear: number;
    readonly commencementMonth: number;
    readonly commencementDay: number;
    readonly provisions: ReturnType<typeof createProvision>[];
  }>;
}): RecordEnvelope[] {
  const provenance = makeProvenance();
  const instrument = createLegalInstrument({
    id: createLegalInstrumentId(options.instrumentId),
    localKind: options.localKind,
    citationLabel: options.citationLabel,
    provenance,
  });
  const records: RecordEnvelope[] = [
    makeEnvelope(`record-${options.instrumentId}`, RECORD_KINDS.legalInstrument, instrument),
  ];
  for (const versionInput of options.versions) {
    const textVersion = createTextVersion({
      id: createTextVersionId(versionInput.id),
      legalInstrumentId: instrument.id,
      editorialStatus: createEditorialStatus({
        localStatus: 'publicacao_original_enacted',
        coreStatus: 'enacted_text',
        sourceLabel: 'Publicação Original',
      }),
      provisions: versionInput.provisions,
      temporalAssertions: [
        createTemporalAssertion({
          role: 'commencement',
          value: createCalendarDate(
            versionInput.commencementYear,
            versionInput.commencementMonth,
            versionInput.commencementDay,
          ),
          resolutionState: 'resolved',
          provenance,
        }),
      ],
      provenance,
    });
    records.push(makeEnvelope(`record-${versionInput.id}`, RECORD_KINDS.textVersion, textVersion));
  }
  const coverage = createCoverageDeclaration({
    legalInstrumentIds: [instrument.id],
    legalTimeRange: { kind: 'all-time' },
    declaredGaps: [],
    provenance,
  });
  records.push(
    makeEnvelope(
      `record-coverage-${options.instrumentId}`,
      RECORD_KINDS.coverageDeclaration,
      coverage,
    ),
  );
  return records;
}

describe('Brazilian reference selection edge cases', () => {
  const adapter = createBrazilAdapter();
  const adapters = createAdapterRegistry([adapter]);

  it('resolves ADCT only as a separate Legal instrument when present', () => {
    const constitutionRecords = fixtureRecords();
    const constitutionReader = createPointInTimeReader({
      records: {
        listByKind: (kind) => constitutionRecords.filter((record) => record.kind === kind),
      },
      adapters,
    });
    expect(() =>
      constitutionReader.readPointInTime({
        selection: 'art. 1º do ADCT',
        queryPosition: '2026-01-20',
      }),
    ).toThrow(/No ingested Legal instrument matches selection/);

    const adctRecords = makeSyntheticInstrumentRecords({
      instrumentId: 'instrument-adct',
      citationLabel: 'Ato das Disposições Constitucionais Transitórias',
      localKind: 'ato_disposicoes_constitucionais_transitorias',
      versions: [
        {
          id: 'version-adct',
          commencementYear: 1988,
          commencementMonth: 10,
          commencementDay: 5,
          provisions: [
            createProvision({
              id: createProvisionId('adct-art-1'),
              localKind: 'artigo',
              label: 'Art. 1º',
              blocks: [createParagraphBlock('Texto transitório sintético.')],
              children: [],
            }),
          ],
        },
      ],
    });
    const allRecords = [...constitutionRecords, ...adctRecords];
    const reader = createPointInTimeReader({
      records: {
        listByKind: (kind) => allRecords.filter((record) => record.kind === kind),
      },
      adapters,
    });
    const adctSelection = reader.readPointInTime({
      selection: 'ADCT',
      queryPosition: '2026-01-20',
    });
    expect(adctSelection.selection.renderedCitation).toBe(
      'Ato das Disposições Constitucionais Transitórias',
    );
    expect(adctSelection.provisions[0]?.blocks).toEqual([
      { kind: 'paragraph', text: 'Texto transitório sintético.' },
    ]);

    const adctProvision = reader.readPointInTime({
      selection: 'art. 1º do ADCT',
      queryPosition: '2026-01-20',
    });
    expect(adctProvision.selection.scope).toEqual({
      kind: 'provision-subtree',
      renderedCitation: 'art. 1º',
    });
    expect(adctProvision.provisions[0]?.citation).toBe(
      'art. 1º do Ato das Disposições Constitucionais Transitórias',
    );
  });

  it('resolves a retired historical Provision with explicit retirement state and cessation qualifier', () => {
    const provenance = makeProvenance();
    const records = makeSyntheticInstrumentRecords({
      instrumentId: 'instrument-history',
      citationLabel: 'Constituição Histórica de 2025',
      localKind: 'constituicao',
      versions: [
        {
          id: 'version-historical',
          commencementYear: 2025,
          commencementMonth: 1,
          commencementDay: 1,
          provisions: [
            createProvision({
              id: createProvisionId('p-art-1'),
              localKind: 'artigo',
              label: 'Art. 1º',
              blocks: [createParagraphBlock('Vigente.')],
              children: [],
            }),
            createProvision({
              id: createProvisionId('p-art-2'),
              localKind: 'artigo',
              label: 'Art. 2º',
              blocks: [createParagraphBlock('Texto histórico revogado.')],
              children: [],
              temporalAssertions: [
                createTemporalAssertion({
                  role: 'cessation',
                  value: createCalendarDate(2026, 1, 15),
                  resolutionState: 'resolved',
                  provenance,
                }),
              ],
            }),
          ],
        },
        {
          id: 'version-current',
          commencementYear: 2026,
          commencementMonth: 1,
          commencementDay: 20,
          provisions: [
            createProvision({
              id: createProvisionId('p-art-1-current'),
              localKind: 'artigo',
              label: 'Art. 1º',
              blocks: [createParagraphBlock('Vigente.')],
              children: [],
            }),
          ],
        },
      ],
    });
    const reader = createPointInTimeReader({
      records: {
        listByKind: (kind) => records.filter((record) => record.kind === kind),
      },
      adapters,
    });
    const reading = reader.readPointInTime({
      selection: 'Constituição Histórica de 2025',
      provision: 'art. 2º',
      queryPosition: '2026-01-20',
    });
    expect(reading.selection.scope).toEqual({
      kind: 'provision-subtree',
      renderedCitation: 'art. 2º',
    });
    expect(reading.provisions).toHaveLength(1);
    expect(reading.provisions[0]).toMatchObject({
      state: 'retired',
      citation: 'art. 2º da Constituição Histórica de 2025',
      blocks: [{ kind: 'paragraph', text: 'Texto histórico revogado.' }],
    });
    expect(reading.references).toHaveLength(2);
    expect(reading.references[0]).toMatchObject({
      rawCitationText: 'Constituição Histórica de 2025',
      resolutionState: 'resolved',
    });
    expect(reading.references[1]).toMatchObject({
      rawCitationText: 'art. 2º',
      resolutionState: 'retired',
      resolvedInstrumentId: 'instrument-history',
      resolvedProvisionIds: ['p-art-2'],
      resolvedTextVersionId: 'version-historical',
      versionQualifier: 'version-historical',
      timeQualifier: null,
    });
    expect(reading.references[1]?.resolutionProvenance?.adapter).toMatchObject({
      adapterId: 'br',
      adapterVersion: '0.1.0',
    });
    expect(reading.references[1]?.parseProvenance).toMatchObject({
      adapterId: 'br',
      adapterVersion: '0.1.0',
    });

    const whole = reader.readPointInTime({
      selection: 'Constituição Histórica de 2025',
      queryPosition: '2026-01-20',
    });
    expect(whole.provisions.map((provision) => provision.label)).toEqual(['Art. 1º']);
  });

  it('does not treat absence without cessation evidence as a retired Provision', () => {
    const records = makeSyntheticInstrumentRecords({
      instrumentId: 'instrument-no-evidence',
      citationLabel: 'Constituição Sem Evidência de 2025',
      localKind: 'constituicao',
      versions: [
        {
          id: 'version-old',
          commencementYear: 2025,
          commencementMonth: 1,
          commencementDay: 1,
          provisions: [
            createProvision({
              id: createProvisionId('old-art-2'),
              localKind: 'artigo',
              label: 'Art. 2º',
              blocks: [createParagraphBlock('Sem evidência.')],
              children: [],
            }),
          ],
        },
        {
          id: 'version-new',
          commencementYear: 2026,
          commencementMonth: 1,
          commencementDay: 20,
          provisions: [
            createProvision({
              id: createProvisionId('new-art-1'),
              localKind: 'artigo',
              label: 'Art. 1º',
              blocks: [createParagraphBlock('Outro artigo.')],
              children: [],
            }),
          ],
        },
      ],
    });
    const reader = createPointInTimeReader({
      records: {
        listByKind: (kind) => records.filter((record) => record.kind === kind),
      },
      adapters,
    });
    expect(() =>
      reader.readPointInTime({
        selection: 'Constituição Sem Evidência de 2025',
        provision: 'art. 2º',
        queryPosition: '2026-01-20',
      }),
    ).toThrow(/Unresolved provision selection "art\. 2º"/);
  });

  it('marks a present Provision retired only when its stored Cessation is effective at the Query position', () => {
    const provenance = makeProvenance();
    const records = makeSyntheticInstrumentRecords({
      instrumentId: 'instrument-cessation',
      citationLabel: 'Constituição com Cessação de 2025',
      localKind: 'constituicao',
      versions: [
        {
          id: 'version-cessation',
          commencementYear: 2025,
          commencementMonth: 1,
          commencementDay: 1,
          provisions: [
            createProvision({
              id: createProvisionId('cessation-art-2'),
              localKind: 'artigo',
              label: 'Art. 2º',
              blocks: [createParagraphBlock('Cessação explícita.')],
              children: [],
              temporalAssertions: [
                createTemporalAssertion({
                  role: 'cessation',
                  value: createCalendarDate(2026, 1, 15),
                  resolutionState: 'resolved',
                  provenance,
                }),
              ],
            }),
          ],
        },
      ],
    });
    const reader = createPointInTimeReader({
      records: {
        listByKind: (kind) => records.filter((record) => record.kind === kind),
      },
      adapters,
    });
    const afterCessation = reader.readPointInTime({
      selection: 'Constituição com Cessação de 2025',
      provision: 'art. 2º',
      queryPosition: '2026-01-20',
    });
    expect(afterCessation.provisions[0]?.state).toBe('retired');
    expect(afterCessation.references[1]?.resolutionState).toBe('retired');
    const beforeCessation = reader.readPointInTime({
      selection: 'Constituição com Cessação de 2025',
      provision: 'art. 2º',
      queryPosition: '2026-01-10',
    });
    expect(beforeCessation.provisions[0]?.state).toBe('in_force');
    expect(beforeCessation.references[1]?.resolutionState).toBe('resolved');
  });

  it('resolves ranges only over same-parent same-kind siblings and honors annex qualifiers', () => {
    const mixedRecords = makeSyntheticInstrumentRecords({
      instrumentId: 'instrument-mixed',
      citationLabel: 'Constituição de Tipos Mistos',
      localKind: 'constituicao',
      versions: [
        {
          id: 'version-mixed',
          commencementYear: 2026,
          commencementMonth: 1,
          commencementDay: 1,
          provisions: [
            createProvision({
              id: createProvisionId('mixed-chapter'),
              localKind: 'capitulo',
              label: 'CAPÍTULO I',
              blocks: [],
              children: [
                createProvision({
                  id: createProvisionId('mixed-art-1'),
                  localKind: 'artigo',
                  label: 'Art. 1º',
                  blocks: [createParagraphBlock('Primeiro artigo.')],
                  children: [],
                }),
                createProvision({
                  id: createProvisionId('mixed-paragraph'),
                  localKind: 'paragrafo',
                  label: '§ 1º',
                  blocks: [createParagraphBlock('Parágrafo interveniente.')],
                  children: [],
                }),
                createProvision({
                  id: createProvisionId('mixed-art-2'),
                  localKind: 'artigo',
                  label: 'Art. 2º',
                  blocks: [createParagraphBlock('Segundo artigo.')],
                  children: [],
                }),
              ],
            }),
          ],
        },
      ],
    });
    const mixedReader = createPointInTimeReader({
      records: {
        listByKind: (kind) => mixedRecords.filter((record) => record.kind === kind),
      },
      adapters,
    });
    const mixedRange = mixedReader.readPointInTime({
      selection: 'Constituição de Tipos Mistos',
      provision: 'arts. 1º a 2º',
      queryPosition: '2026-01-20',
    });
    expect(mixedRange.provisions.map((provision) => provision.label)).toEqual([
      'Art. 1º',
      'Art. 2º',
    ]);

    const annexRecords = makeSyntheticInstrumentRecords({
      instrumentId: 'instrument-annex-range',
      citationLabel: 'Constituição com Anexo',
      localKind: 'constituicao',
      versions: [
        {
          id: 'version-annex-range',
          commencementYear: 2026,
          commencementMonth: 1,
          commencementDay: 1,
          provisions: [
            createProvision({
              id: createProvisionId('root-art-1'),
              localKind: 'artigo',
              label: 'Art. 1º',
              blocks: [createParagraphBlock('Raiz 1.')],
              children: [],
            }),
            createProvision({
              id: createProvisionId('root-art-2'),
              localKind: 'artigo',
              label: 'Art. 2º',
              blocks: [createParagraphBlock('Raiz 2.')],
              children: [],
            }),
            createProvision({
              id: createProvisionId('annex-root'),
              localKind: 'anexo',
              label: 'ANEXO I',
              blocks: [],
              children: [
                createProvision({
                  id: createProvisionId('annex-art-1'),
                  localKind: 'artigo',
                  label: 'Art. 1º',
                  blocks: [createParagraphBlock('Anexo 1.')],
                  children: [],
                }),
                createProvision({
                  id: createProvisionId('annex-art-2'),
                  localKind: 'artigo',
                  label: 'Art. 2º',
                  blocks: [createParagraphBlock('Anexo 2.')],
                  children: [],
                }),
              ],
            }),
          ],
        },
      ],
    });
    const annexReader = createPointInTimeReader({
      records: {
        listByKind: (kind) => annexRecords.filter((record) => record.kind === kind),
      },
      adapters,
    });
    const annexRange = annexReader.readPointInTime({
      selection: 'Constituição com Anexo',
      provision: 'arts. 1º a 2º do Anexo I',
      queryPosition: '2026-01-20',
    });
    expect(annexRange.selection.scope).toEqual({
      kind: 'provision-range',
      renderedCitation: 'arts. 1º a 2º do Anexo I',
    });
    expect(annexRange.provisions.map((provision) => provision.blocks)).toEqual([
      [{ kind: 'paragraph', text: 'Anexo 1.' }],
      [{ kind: 'paragraph', text: 'Anexo 2.' }],
    ]);
  });
});
