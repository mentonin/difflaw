import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  createCalendarDate,
  createCaptureMetadata,
  createLegalInstrumentId,
  createProvisionId,
  createQueryPosition,
  createRecordId,
  createTextVersionId,
} from '@difflaw/core';
import { parseIsoDateOnly, type SourceArtefactSnapshot } from '@difflaw/adapter-contract';
import { createBrazilAdapter } from '../src/index.js';

const FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../tests/fixtures/br-synthetic-constitution',
);
const PARTIAL_FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../tests/fixtures/br-dou-partial',
);
const COMPILED_FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../tests/fixtures/br-compiled',
);
const RETIFICACAO_FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../tests/fixtures/br-dou-retificacao',
);
const REPUBLICACAO_FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../../tests/fixtures/br-dou-republicacao',
);

function fixtureSnapshot(dir = FIXTURE_DIR): SourceArtefactSnapshot {
  const bytes = new Uint8Array(readFileSync(resolve(dir, 'source.html')));
  const manifest = JSON.parse(readFileSync(resolve(dir, 'capture.json'), 'utf8')) as {
    source: {
      id: string;
      name: string;
      issuingBody: string;
      publicationReference: string;
      publicationDate?: string;
      edition?: string;
      section?: string;
      page?: string;
    };
    capture: {
      retrievedAt: string;
      origin: string;
      mediaType: string;
      sha256?: string;
      extractionTooling: { name: string; version: string };
      authenticityNotes?: ReadonlyArray<string>;
      ocrNotes?: ReadonlyArray<string>;
      accessWarnings?: ReadonlyArray<string>;
    };
    declaredAliases?: ReadonlyArray<string>;
    correction?: { kind: string; correctsCaptureId: string; sourceBasis?: string | null };
  };
  const { publicationDate, ...sourceRest } = manifest.source;
  return {
    bytes,
    sha256: manifest.capture.sha256 ?? sha256Hex(bytes),
    mediaType: manifest.capture.mediaType,
    source: {
      ...sourceRest,
      publicationDate: publicationDate ? parseIsoDateOnly(publicationDate) : null,
      edition: manifest.source.edition ?? null,
      section: manifest.source.section ?? null,
      page: manifest.source.page ?? null,
    },
    capture: createCaptureMetadata({
      retrievedAt: manifest.capture.retrievedAt,
      origin: manifest.capture.origin,
      mediaType: manifest.capture.mediaType,
      artefactSha256: manifest.capture.sha256 ?? sha256Hex(bytes),
      extractionTooling: manifest.capture.extractionTooling,
      authenticityNotes: manifest.capture.authenticityNotes ?? [],
      ocrNotes: manifest.capture.ocrNotes ?? [],
      accessWarnings: manifest.capture.accessWarnings ?? [],
      declaredAliases: manifest.declaredAliases ?? [],
      correction: manifest.correction
        ? {
            kind: manifest.correction.kind,
            correctsCaptureId: manifest.correction.correctsCaptureId,
            sourceBasis: manifest.correction.sourceBasis ?? null,
          }
        : null,
    }),
  };
}

function sha256Hex(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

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

describe('Brazilian adapter walking-skeleton slice', () => {
  const adapter = createBrazilAdapter();

  it('declares br 0.1.0 with citation parsing and reference-resolution capabilities', () => {
    expect(adapter.manifest.adapterId).toBe('br');
    expect(adapter.manifest.adapterVersion).toBe('0.1.0');
    expect(adapter.manifest.capabilities).toEqual([
      'source-classification',
      'text-version-extraction',
      'candidate-validation',
      'citation-rendering',
      'citation-parsing',
      'reference-resolution',
      'date-only-query-expansion',
    ]);
    expect(adapter.manifest.ruleIds).toContain('T-BR-09');
    expect(adapter.manifest.ruleIds).toContain('S-BR-26');
    expect(adapter.manifest.ruleIds).toContain('S-BR-27');
  });

  it('classifies the DOU-style fixture as an enacted original publication', () => {
    const classification = adapter.classifySourceArtefact(fixtureSnapshot());
    expect(classification.recognised).toBe(true);
    expect(classification.sourceRole).toBe('official_publication');
    expect(classification.artefactKind).toBe('dou_act_page');
    expect(classification.supportsExtraction).toBe(true);
    expect(classification.correction).toBeNull();
    expect(classification.editorialStatus).toEqual({
      localStatus: 'publicacao_original_enacted',
      coreStatus: 'enacted_text',
      sourceLabel: 'Publicação Original',
    });
  });

  it('extracts one Text version with ordered Provision structure, blocks, and temporal assertions', () => {
    const extraction = adapter.extractTextVersion(fixtureSnapshot(), {
      ids: deterministicIds(),
    });
    expect(extraction.findings).toEqual([]);
    expect(extraction.candidate).not.toBeNull();
    const extracted = extraction.candidate;
    if (!extracted?.legalInstrument) {
      throw new Error('Expected extracted Legal instrument');
    }
    expect(extracted.legalInstrument.localKind).toBe('constituicao');
    expect(extracted.legalInstrument.citationLabel).toBe('Constituição Sintética de 2026');
    expect(extracted.legalInstrument.summary).toBe(
      'Texto constitucional sintético usado apenas como fixture de desenvolvimento.',
    );
    expect(extracted.legalInstrument.aliases.map((entry) => entry.alias)).toEqual(['CS/2026']);
    expect(extracted.textVersion.editorialStatus.coreStatus).toBe('enacted_text');
    expect(extracted.textVersion.provenance.officialSources).toHaveLength(1);
    expect(extracted.textVersion.provenance.captures).toHaveLength(1);
    expect(extracted.textVersion.provenance.adapter.adapterId).toBe('br');
    expect(extracted.textVersion.provenance.adapter.adapterVersion).toBe('0.1.0');

    const chapter = extracted.textVersion.provisions[0];
    expect(chapter?.localKind).toBe('capitulo');
    expect(chapter?.label).toBe('CAPÍTULO I');
    expect(chapter?.blocks).toEqual([{ kind: 'heading', text: 'DOS PRINCÍPIOS FUNDAMENTAIS' }]);
    expect(chapter?.children.map((child) => child.label)).toEqual([
      'Art. 1º',
      'Art. 2º',
      'Art. 3º',
      'Art. 4º',
    ]);
    expect(chapter?.children[0]?.children.map((child) => child.label)).toEqual(['§ 1º', '§ 2º']);
    expect(chapter?.children[1]?.children.map((child) => child.label)).toEqual(['I –', 'II –']);
    expect(chapter?.children[2]?.blocks.map((block) => block.kind)).toEqual([
      'paragraph',
      'quote',
      'table',
      'note',
    ]);
    expect(chapter?.children[2]?.blocks[2]).toEqual({
      kind: 'table',
      rows: [
        ['Bloco', 'Finalidade'],
        ['tabela', 'preservação estrutural'],
      ],
    });
    const annex = extracted.textVersion.provisions[1];
    expect(annex?.localKind).toBe('anexo');
    expect(annex?.label).toBe('ANEXO I');
    expect(annex?.children.map((child) => child.label)).toEqual(['Art. 1º']);

    const assertions = extracted.textVersion.temporalAssertions;
    expect(assertions.map((item) => item.role)).toEqual([
      'enactment',
      'publication',
      'commencement',
    ]);
    expect(assertions[0]?.value).toEqual({ kind: 'date', year: 2026, month: 1, day: 10 });
    expect(assertions[0]?.ruleId).toBe('T-BR-02');
    expect(assertions[1]?.value).toEqual({ kind: 'date', year: 2026, month: 1, day: 15 });
    expect(assertions[1]?.ruleId).toBe('T-BR-03');
    expect(assertions[2]?.value).toEqual({ kind: 'date', year: 2026, month: 1, day: 20 });
    expect(assertions[2]?.ruleId).toBe('T-BR-R03');

    const ids: string[] = [];
    const collect = (node: (typeof extracted.textVersion.provisions)[number]) => {
      ids.push(node.id);
      node.children.forEach(collect);
    };
    extracted.textVersion.provisions.forEach(collect);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('renders adapter-owned citations for instruments, provision paths, ranges, and context qualifiers', () => {
    expect(
      adapter.renderCitation({
        kind: 'instrument',
        instrumentCitationLabel: 'Constituição Sintética de 2026',
      }),
    ).toBe('Constituição Sintética de 2026');
    expect(
      adapter.renderCitation({
        kind: 'provision',
        instrumentCitationLabel: 'Constituição Sintética de 2026',
        provisionPath: [{ localKind: 'artigo', label: 'Art. 1º' }],
      }),
    ).toBe('art. 1º da Constituição Sintética de 2026');
    expect(
      adapter.renderCitation({
        kind: 'provision',
        instrumentCitationLabel: 'Constituição Sintética de 2026',
        provisionPath: [
          { localKind: 'artigo', label: 'Art. 2º' },
          { localKind: 'inciso', label: 'II –' },
        ],
      }),
    ).toBe('art. 2º, inciso II da Constituição Sintética de 2026');
    expect(
      adapter.renderCitation({
        kind: 'provision-range',
        instrumentCitationLabel: 'Constituição Sintética de 2026',
        parentPath: [],
        endpointLocalKind: 'artigo',
        startLabel: '1º',
        endLabel: '3º',
      }),
    ).toBe('arts. 1º a 3º da Constituição Sintética de 2026');
    expect(
      adapter.renderCitation({
        kind: 'provision-range',
        instrumentCitationLabel: 'Constituição Sintética de 2026',
        parentPath: [],
        endpointLocalKind: 'paragrafo',
        startLabel: '1º',
        endLabel: '2º',
      }),
    ).toBe('§§ 1º a 2º da Constituição Sintética de 2026');
    expect(
      adapter.renderCitation({
        kind: 'provision',
        instrumentCitationLabel: null,
        provisionPath: [{ localKind: 'artigo', label: 'Art. 2º' }],
        contextQualifiers: [{ localKind: 'anexo', label: 'Anexo I' }],
      }),
    ).toBe('art. 2º do Anexo I');
  });

  it('expands date-only Query positions under T-BR-09 with a recorded assumption', () => {
    const expanded = adapter.expandQueryPosition(
      createQueryPosition({ legalTime: parseIsoDateOnly('2026-01-15') }),
    );
    expect(expanded.expanded.legalTime).toEqual({
      kind: 'instant',
      iso: '2026-01-15T00:00:00-03:00',
    });
    expect(expanded.assumptions).toHaveLength(1);
    expect(expanded.assumptions[0]).toMatchObject({
      ruleId: 'T-BR-09',
      adapterId: 'br',
      adapterVersion: '0.1.0',
    });
    expect(expanded.assumptions[0]?.description).toContain('America/Sao_Paulo');

    const leap = adapter.expandQueryPosition(
      createQueryPosition({ legalTime: createCalendarDate(2024, 2, 29) }),
    );
    expect(leap.expanded.legalTime).toEqual({
      kind: 'instant',
      iso: '2024-02-29T00:00:00-03:00',
    });
    const historicalDst = adapter.expandQueryPosition(
      createQueryPosition({ legalTime: createCalendarDate(2018, 1, 15) }),
    );
    expect(historicalDst.expanded.legalTime).toEqual({
      kind: 'instant',
      iso: '2018-01-15T00:00:00-02:00',
    });
    expect(() =>
      adapter.expandQueryPosition(
        createQueryPosition({ legalTime: createCalendarDate(2026, 2, 30) }),
      ),
    ).toThrow(/Invalid Gregorian calendar date/);
  });

  it('classifies compiled/consolidated sources as caveated official compiled text', () => {
    const classification = adapter.classifySourceArtefact(fixtureSnapshot(COMPILED_FIXTURE_DIR));
    expect(classification.recognised).toBe(true);
    expect(classification.sourceRole).toBe('official_compilation');
    expect(classification.artefactKind).toBe('compiled_portal_html');
    expect(classification.supportsExtraction).toBe(false);
    expect(classification.editorialStatus?.coreStatus).toBe('official_compiled_text');
    const findings = adapter.validateCandidate({
      captureId: 'capture-compiled',
      snapshot: fixtureSnapshot(COMPILED_FIXTURE_DIR),
      classification,
      classificationContext: {},
      candidate: null,
      extractionFindings: [],
    });
    expect(findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ ruleId: 'V-BR-R11', severity: 'warning' }),
      ]),
    );
  });

  it('extracts partial candidates with unresolved Commencement and a T-BR-R18 finding', () => {
    const snapshot = fixtureSnapshot(PARTIAL_FIXTURE_DIR);
    const extraction = adapter.extractTextVersion(snapshot, { ids: deterministicIds() });
    expect(extraction.candidate).not.toBeNull();
    expect(extraction.findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ ruleId: 'T-BR-R18', severity: 'warning' }),
      ]),
    );
    const commencement = extraction.candidate?.textVersion.temporalAssertions.find(
      (assertion) => assertion.role === 'commencement',
    );
    expect(commencement).toMatchObject({
      resolutionState: 'unresolved',
      value: { kind: 'unknown' },
      ruleId: 'T-BR-R18',
    });
  });

  it('classifies pre-commencement retification under E-BR-R01 without creating a Legal change', () => {
    const snapshot = fixtureSnapshot(RETIFICACAO_FIXTURE_DIR);
    const context = {
      correction: {
        kind: 'retificacao',
        correctsCaptureId: 'original-capture',
        sourceBasis: null,
        originalCaptureFound: true,
        originalPublicationDate: parseIsoDateOnly('2026-01-15'),
        originalCommencementDate: parseIsoDateOnly('2026-01-20'),
        originalCommencementResolution: 'resolved' as const,
        originalTextVersionId: 'original-text-version',
        originalLegalInstrumentId: 'original-instrument',
      },
    };
    const classification = adapter.classifySourceArtefact(snapshot, context);
    expect(classification.correction).toMatchObject({
      policyRuleId: 'E-BR-R01',
      classification: 'non_legal_correction',
      emitsCorrectedTextVersion: true,
    });
    expect(classification.editorialStatus?.coreStatus).toBe('official_correction');
  });

  it('routes correction policy variants to the expected E-BR rules', () => {
    const makeContext = (
      overrides: Partial<{
        kind: string;
        originalCommencementDate: string | null;
        sourceBasis: string | null;
        originalCaptureFound: boolean;
      }>,
    ) => ({
      correction: {
        kind: overrides.kind ?? 'retificacao',
        correctsCaptureId: 'original-capture',
        sourceBasis: overrides.sourceBasis ?? null,
        originalCaptureFound: overrides.originalCaptureFound ?? true,
        originalPublicationDate: parseIsoDateOnly('2026-01-15'),
        originalCommencementDate: overrides.originalCommencementDate
          ? parseIsoDateOnly(overrides.originalCommencementDate)
          : null,
        originalCommencementResolution: 'resolved' as const,
        originalTextVersionId: 'original-text-version',
        originalLegalInstrumentId: 'original-instrument',
      },
    });
    const retificacao = fixtureSnapshot(RETIFICACAO_FIXTURE_DIR);
    const republicacao = fixtureSnapshot(REPUBLICACAO_FIXTURE_DIR);

    expect(
      adapter.classifySourceArtefact(
        republicacao,
        makeContext({ kind: 'republicacao', originalCommencementDate: '2026-03-01' }),
      ).correction,
    ).toMatchObject({ policyRuleId: 'E-BR-R02', classification: 'non_legal_correction' });
    expect(
      adapter.classifySourceArtefact(
        retificacao,
        makeContext({ originalCommencementDate: '2026-01-10' }),
      ).correction,
    ).toMatchObject({ policyRuleId: 'E-BR-R03', classification: 'legal_change_candidate' });
    expect(
      adapter.classifySourceArtefact(
        retificacao,
        makeContext({
          originalCommencementDate: '2026-01-10',
          sourceBasis: 'altera a vigência da lei',
        }),
      ).correction,
    ).toMatchObject({ policyRuleId: 'E-BR-R06', classification: 'legal_change_candidate' });
    expect(
      adapter.classifySourceArtefact(
        retificacao,
        makeContext({
          sourceBasis: 'art. 74, § 3º: não afeta a substância nem o alcance do ato',
        }),
      ).correction,
    ).toMatchObject({ policyRuleId: 'E-BR-R05', classification: 'non_legal_correction' });
    expect(
      adapter.classifySourceArtefact(
        republicacao,
        makeContext({
          kind: 'republicacao',
          originalCommencementDate: '2026-01-10',
          sourceBasis: 'mera conformidade com o original assinado; não altera o texto normativo',
        }),
      ).correction,
    ).toMatchObject({ policyRuleId: 'E-BR-R04', classification: 'non_legal_correction' });
    expect(
      adapter.classifySourceArtefact(retificacao, makeContext({ kind: 'errata' })).correction,
    ).toMatchObject({
      policyRuleId: 'E-BR-R08',
      classification: 'non_legal_correction',
      emitsCorrectedTextVersion: false,
    });
    expect(
      adapter.classifySourceArtefact(retificacao, makeContext({ originalCaptureFound: false }))
        .correction,
    ).toMatchObject({
      policyRuleId: 'E-BR-R07',
      classification: 'unresolved',
      emitsCorrectedTextVersion: false,
    });
  });
});
