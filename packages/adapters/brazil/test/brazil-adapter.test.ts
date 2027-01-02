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

function fixtureSnapshot(): SourceArtefactSnapshot {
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
    aliases?: ReadonlyArray<string>;
  };
  return {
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
    ...(manifest.aliases ? { declaredAliases: manifest.aliases } : {}),
  };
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
    expect(classification.editorialStatus).toEqual({
      localStatus: 'publicacao_original_enacted',
      coreStatus: 'enacted_text',
      sourceLabel: 'Publicação Original',
    });
  });

  it('extracts one Text version with ordered Provision structure, blocks, and temporal assertions', () => {
    const extracted = adapter.extractTextVersion(fixtureSnapshot(), {
      ids: deterministicIds(),
    });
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
    expect(assertions[1]?.value).toEqual({ kind: 'date', year: 2026, month: 1, day: 15 });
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
});
