import { describe, expect, it } from 'vitest';
import {
  canonicalJson,
  createAdapterProvenance,
  createCalendarDate,
  createCaptureMetadata,
  createCitationAliasAssertion,
  createCoverageDeclaration,
  createEditorialStatus,
  createHeadingBlock,
  createLegalInstrument,
  createLegalInstrumentId,
  createNoteBlock,
  createOfficialSource,
  createParagraphBlock,
  createProvision,
  createProvisionId,
  createProvenance,
  createQueryPosition,
  createQuoteBlock,
  createReference,
  createReferenceInstrumentCitation,
  createTableBlock,
  createTemporalAssertion,
  createTextVersion,
  createTextVersionId,
  createUuidV7Minter,
} from '../src/index.js';

const provenance = createProvenance({
  officialSources: [
    createOfficialSource({
      id: 'source-1',
      name: 'Diário Oficial Sintético',
      issuingBody: 'Imprensa Nacional Sintética',
      publicationReference: 'Edição 001, Seção 1, página 1',
    }),
  ],
  captures: [
    createCaptureMetadata({
      retrievedAt: '2026-01-15T12:00:00.000Z',
      origin: 'https://synthetic.invalid/dou/001',
      mediaType: 'text/html',
      artefactSha256: 'a'.repeat(64),
      extractionTooling: { name: 'difflaw-html-extractor', version: '0.1.0' },
      authenticityNotes: ['Synthetic fixture'],
      ocrNotes: [],
      accessWarnings: [],
    }),
  ],
  adapter: createAdapterProvenance({
    adapterId: 'br',
    adapterVersion: '0.1.0',
    ruleIds: ['S-BR-02'],
  }),
});

function sampleProvision(id: string, child?: ReturnType<typeof createProvision>) {
  return createProvision({
    id: createProvisionId(id),
    localKind: 'artigo',
    label: 'Art. 1º',
    blocks: [createParagraphBlock('Texto exato, com acentuação: ação.')],
    children: child ? [child] : [],
  });
}

describe('core identity and immutability invariants', () => {
  it('mints opaque UUIDv7-shaped identifiers without deriving them from content', () => {
    const minter = createUuidV7Minter();
    const ids = [minter.legalInstrumentId(), minter.provisionId(), minter.textVersionId()];
    const uuidV7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
    for (const id of ids) {
      expect(id).toMatch(uuidV7);
    }
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('rejects empty or whitespace-padded opaque identifiers', () => {
    expect(() => createLegalInstrumentId('')).toThrow(/non-empty opaque/);
    expect(() => createLegalInstrumentId(' padded ')).toThrow(/non-empty opaque/);
  });

  it('freezes immutable values and preserves exact text without normalization', () => {
    const text = '  Art. 1º — ação\r\n';
    const provision = sampleProvision('p-1');
    const instrument = createLegalInstrument({
      id: createLegalInstrumentId('instrument-1'),
      localKind: 'constituicao',
      citationLabel: 'Constituição Sintética de 2026',
      provenance,
    });
    const version = createTextVersion({
      id: createTextVersionId('version-1'),
      legalInstrumentId: instrument.id,
      editorialStatus: createEditorialStatus({
        localStatus: 'publicacao_original_enacted',
        coreStatus: 'enacted_text',
        sourceLabel: 'Publicação Original',
      }),
      provisions: [
        createProvision({
          id: createProvisionId('p-text'),
          localKind: 'artigo',
          label: 'Art. 1º',
          blocks: [
            createParagraphBlock(text),
            createHeadingBlock('DOS PRINCÍPIOS'),
            createQuoteBlock('Citação'),
            createTableBlock([['Coluna A', 'Coluna B']]),
            createNoteBlock('Nota'),
          ],
          children: [provision],
        }),
      ],
      temporalAssertions: [],
      provenance,
    });

    expect(Object.isFrozen(version)).toBe(true);
    expect(Object.isFrozen(version.provisions[0]?.blocks[0])).toBe(true);
    expect(version.provisions[0]?.blocks[0]).toEqual({ kind: 'paragraph', text });
  });

  it('rejects duplicate Provision identity inside one Text version tree', () => {
    const duplicate = createProvision({
      id: createProvisionId('same-provision'),
      localKind: 'inciso',
      label: 'I –',
      blocks: [createParagraphBlock('Um')],
      children: [],
    });
    const parent = sampleProvision('same-provision', duplicate);
    expect(() =>
      createTextVersion({
        id: createTextVersionId('version-1'),
        legalInstrumentId: createLegalInstrumentId('instrument-1'),
        editorialStatus: createEditorialStatus({
          localStatus: 'publicacao_original_enacted',
          coreStatus: 'enacted_text',
          sourceLabel: 'Publicação Original',
        }),
        provisions: [parent],
        temporalAssertions: [],
        provenance,
      }),
    ).toThrow(/occurs more than once/);
  });

  it('validates and freezes legal-time values, Query positions, temporal assertions, and coverage', () => {
    const date = createCalendarDate(2026, 1, 15);
    expect(date).toEqual({ kind: 'date', year: 2026, month: 1, day: 15 });
    expect(Object.isFrozen(date)).toBe(true);

    const query = createQueryPosition({ legalTime: date });
    expect(Object.isFrozen(query)).toBe(true);

    const assertion = createTemporalAssertion({
      role: 'commencement',
      value: date,
      resolutionState: 'resolved',
      ruleId: 'rule-1',
      provenance,
    });
    expect(Object.isFrozen(assertion)).toBe(true);

    const coverage = createCoverageDeclaration({
      legalInstrumentIds: ['instrument-1'],
      legalTimeRange: { kind: 'all-time' },
      declaredGaps: [],
      provenance,
    });
    expect(Object.isFrozen(coverage)).toBe(true);
  });

  it('canonicalizes JSON deterministically without altering stored text semantics', () => {
    expect(canonicalJson({ b: 1, a: { d: 'ação\r\n', c: [2, 1] } })).toBe(
      '{"a":{"c":[2,1],"d":"ação\\r\\n"},"b":1}',
    );
  });

  it('models structured References with raw text, qualifiers, provenance, and resolution state', () => {
    const reference = createReference({
      rawCitationText: 'art. 2º do Anexo I da Constituição Sintética de 2026',
      target: {
        kind: 'provision',
        instrument: createReferenceInstrumentCitation({
          rawText: 'Constituição Sintética de 2026',
        }),
        path: [{ localKind: 'artigo', label: 'Art. 2º' }],
      },
      contextQualifiers: [{ localKind: 'anexo', label: 'Anexo I' }],
      timeQualifier: createCalendarDate(2026, 1, 20),
      versionQualifier: 'v1',
      resolutionState: 'unresolved',
      parseProvenance: createAdapterProvenance({
        adapterId: 'br',
        adapterVersion: '0.1.0',
        ruleIds: ['S-BR-29'],
      }),
    });
    expect(Object.isFrozen(reference)).toBe(true);
    expect(reference.rawCitationText).toBe('art. 2º do Anexo I da Constituição Sintética de 2026');
    expect(reference.contextQualifiers).toEqual([{ localKind: 'anexo', label: 'Anexo I' }]);

    const resolved = createReference({
      ...reference,
      resolutionState: 'resolved',
      resolutionProvenance: provenance,
      resolvedInstrumentId: createLegalInstrumentId('instrument-1'),
      resolvedProvisionIds: [createProvisionId('p-2')],
      resolvedTextVersionId: createTextVersionId('version-1'),
    });
    expect(resolved.resolutionState).toBe('resolved');
    expect(() =>
      createReference({
        ...reference,
        resolutionState: 'resolved',
      }),
    ).toThrow(/resolved Reference requires/);
  });

  it('supports Provision-level Temporal assertions and provenance-bearing instrument aliases', () => {
    const assertion = createTemporalAssertion({
      role: 'cessation',
      value: createCalendarDate(2026, 1, 15),
      resolutionState: 'resolved',
      provenance,
    });
    const provision = createProvision({
      id: createProvisionId('p-1'),
      localKind: 'artigo',
      label: 'Art. 1º',
      blocks: [],
      children: [],
      temporalAssertions: [assertion],
    });
    expect(provision.temporalAssertions).toEqual([assertion]);
    expect(Object.isFrozen(provision.temporalAssertions[0])).toBe(true);

    const alias = createCitationAliasAssertion({ alias: 'CS/2026', provenance });
    const instrument = createLegalInstrument({
      id: createLegalInstrumentId('instrument-1'),
      localKind: 'constituicao',
      citationLabel: 'Constituição Sintética de 2026',
      aliases: [alias],
      provenance,
    });
    expect(instrument.aliases).toEqual([alias]);
    expect(Object.isFrozen(instrument.aliases[0])).toBe(true);
  });
});
