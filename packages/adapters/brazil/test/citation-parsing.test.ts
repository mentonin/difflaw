import { describe, expect, it } from 'vitest';
import {
  createAdapterProvenance,
  createLegalInstrument,
  createLegalInstrumentId,
  createProvenance,
} from '@difflaw/core';
import type { Reference } from '@difflaw/core';
import { createBrazilAdapter } from '../src/index.js';

const adapter = createBrazilAdapter();

function parseSingle(raw: string): Reference {
  const parsed = adapter.parseCitation(raw);
  expect(parsed.references).toHaveLength(1);
  return parsed.references[0] as Reference;
}

function citationTarget(reference: Reference): Parameters<typeof adapter.renderCitation>[0] {
  const target = reference.target;
  if (target.kind === 'instrument') {
    return {
      kind: 'instrument',
      instrumentCitationLabel:
        target.instrument?.canonicalLabel ??
        target.instrument?.rawText ??
        reference.rawCitationText,
    };
  }
  if (target.kind === 'provision') {
    return {
      kind: 'provision',
      instrumentCitationLabel:
        target.instrument?.canonicalLabel ?? target.instrument?.rawText ?? null,
      provisionPath: target.path,
      contextQualifiers: reference.contextQualifiers,
    };
  }
  if (target.kind === 'provision-range') {
    return {
      kind: 'provision-range',
      instrumentCitationLabel:
        target.instrument?.canonicalLabel ?? target.instrument?.rawText ?? null,
      parentPath: target.parentPath,
      endpointLocalKind: target.endpointLocalKind,
      startLabel: target.startLabel,
      endLabel: target.endLabel,
      contextQualifiers: reference.contextQualifiers,
    };
  }
  throw new Error(`Unexpected target kind: ${target.kind}`);
}

describe('Brazilian citation parsing', () => {
  it('parses standard instrument citation forms, dates, shorthand, and aliases with provenance', () => {
    const full = parseSingle('Lei nº 8.078, de 11 de setembro de 1990');
    expect(full.rawCitationText).toBe('Lei nº 8.078, de 11 de setembro de 1990');
    expect(full.target.kind).toBe('instrument');
    if (full.target.kind === 'instrument') {
      expect(full.target.instrument).toEqual({
        rawText: 'Lei nº 8.078, de 11 de setembro de 1990',
        canonicalLabel: 'Lei nº 8.078, de 11 de setembro de 1990',
      });
    }
    expect(full.resolutionState).toBe('partially_resolved');
    expect(full.parseProvenance).toMatchObject({
      adapterId: 'br',
      adapterVersion: '0.1.0',
    });
    expect(full.parseProvenance.ruleIds).toContain('S-BR-26');
    expect(full.parseProvenance.ruleIds).not.toContain('S-BR-34');
    expect(full.parseProvenance.ruleIds).not.toContain('S-BR-32');

    const short = parseSingle('LC 95/1998');
    if (short.target.kind === 'instrument') {
      expect(short.target.instrument?.canonicalLabel).toBe('Lei Complementar nº 95/1998');
    }

    const numeric = parseSingle('Decreto nº 12.002, 22/04/2024');
    if (numeric.target.kind === 'instrument') {
      expect(numeric.target.instrument?.canonicalLabel).toBe(
        'Decreto nº 12.002, de 22 de abril de 2024',
      );
    }

    const iso = parseSingle('Lei nº 8.078/1990-09-11');
    expect(iso.resolutionState).toBe('unresolved');
    expect(iso.unresolvedParts.length).toBeGreaterThan(0);

    const isoValid = parseSingle('Lei nº 8.078, 1990-09-11');
    if (isoValid.target.kind === 'instrument') {
      expect(isoValid.target.instrument?.canonicalLabel).toBe(
        'Lei nº 8.078, de 11 de setembro de 1990',
      );
    }

    const cf = parseSingle('CF/1988');
    if (cf.target.kind === 'instrument') {
      expect(cf.target.instrument?.canonicalLabel).toBe(
        'Constituição da República Federativa do Brasil de 1988',
      );
    }

    const cfLong = parseSingle('Constituição Federal');
    if (cfLong.target.kind === 'instrument') {
      expect(cfLong.target.instrument?.canonicalLabel).toBe(
        'Constituição da República Federativa do Brasil de 1988',
      );
    }

    const adct = parseSingle('ADCT');
    if (adct.target.kind === 'instrument') {
      expect(adct.target.instrument?.canonicalLabel).toBe(
        'Ato das Disposições Constitucionais Transitórias',
      );
    }
  });

  it('keeps invalid dates unresolved with raw text preserved', () => {
    const parsed = adapter.parseCitation('Lei nº 8.078, de 31 de fevereiro de 1990');
    expect(parsed.errors.length).toBeGreaterThan(0);
    const reference = parsed.references[0] as Reference;
    expect(reference.rawCitationText).toBe('Lei nº 8.078, de 31 de fevereiro de 1990');
    expect(reference.resolutionState).toBe('unresolved');
    expect(reference.unresolvedParts.length).toBeGreaterThan(0);
  });

  it('parses Provision paths including caput, paragraphs, incisos, alíneas, and items', () => {
    const reference = parseSingle(
      'art. 5º, § 2º, inciso II, alínea a, da Lei nº 8.078, de 11 de setembro de 1990',
    );
    expect(reference.rawCitationText).toBe(
      'art. 5º, § 2º, inciso II, alínea a, da Lei nº 8.078, de 11 de setembro de 1990',
    );
    expect(reference.resolutionState).not.toBe('ambiguous');
    expect(reference.unresolvedParts).toEqual([]);
    expect(reference.target).toMatchObject({
      kind: 'provision',
      path: [
        { localKind: 'artigo', label: 'Art. 5º' },
        { localKind: 'paragrafo', label: '§ 2º' },
        { localKind: 'inciso', label: 'II' },
        { localKind: 'alinea', label: 'a' },
      ],
    });
    expect(adapter.renderCitation(citationTarget(reference))).toBe(
      'art. 5º, § 2º, inciso II, alínea a da Lei nº 8.078, de 11 de setembro de 1990',
    );

    const caput = parseSingle('caput do art. 5º da Lei nº 8.078, de 11 de setembro de 1990');
    expect(caput.target).toMatchObject({
      kind: 'provision',
      path: [
        { localKind: 'artigo', label: 'Art. 5º' },
        { localKind: 'caput', label: 'caput' },
      ],
    });
    expect(adapter.renderCitation(citationTarget(caput))).toBe(
      'art. 5º, caput da Lei nº 8.078, de 11 de setembro de 1990',
    );
  });

  it('parses ordered ranges and preserves unresolved endpoints', () => {
    const articles = parseSingle('arts. 5º a 7º da Lei nº 8.078, de 11 de setembro de 1990');
    expect(articles.target).toMatchObject({
      kind: 'provision-range',
      parentPath: [],
      endpointLocalKind: 'artigo',
      startLabel: '5º',
      endLabel: '7º',
    });
    expect(adapter.renderCitation(citationTarget(articles))).toBe(
      'arts. 5º a 7º da Lei nº 8.078, de 11 de setembro de 1990',
    );

    const paragraphs = parseSingle('art. 5º, §§ 1º a 3º da Lei nº 8.078');
    expect(paragraphs.target).toMatchObject({
      kind: 'provision-range',
      parentPath: [{ localKind: 'artigo', label: 'Art. 5º' }],
      endpointLocalKind: 'paragrafo',
      startLabel: '1º',
      endLabel: '3º',
    });
    expect(adapter.renderCitation(citationTarget(paragraphs))).toBe(
      'art. 5º, §§ 1º a 3º da Lei nº 8.078',
    );

    const incisos = parseSingle('art. 2º, incisos I a III da Constituição Federal');
    expect(incisos.target).toMatchObject({
      kind: 'provision-range',
      parentPath: [{ localKind: 'artigo', label: 'Art. 2º' }],
      endpointLocalKind: 'inciso',
      startLabel: 'I',
      endLabel: 'III',
    });

    const alineas = parseSingle('alíneas a a c da Lei nº 8.078');
    expect(alineas.target).toMatchObject({
      kind: 'provision-range',
      endpointLocalKind: 'alinea',
      startLabel: 'a',
      endLabel: 'c',
    });
    expect(adapter.renderCitation(citationTarget(alineas))).toBe('alíneas a a c da Lei nº 8.078');

    const invalidRange = parseSingle('arts. x a y da Lei nº 8.078');
    expect(invalidRange.resolutionState).toBe('unresolved');
    expect(invalidRange.unresolvedParts.length).toBeGreaterThan(0);
  });

  it('preserves annex and ADCT context qualifiers', () => {
    const annex = parseSingle('art. 2º do Anexo I');
    expect(annex.target).toMatchObject({
      kind: 'provision',
      instrument: null,
      path: [{ localKind: 'artigo', label: 'Art. 2º' }],
    });
    expect(annex.contextQualifiers).toEqual([{ localKind: 'anexo', label: 'Anexo I' }]);

    const fullAnnex = parseSingle('art. 2º do Anexo I da Constituição Sintética de 2026');
    expect(fullAnnex.target).toMatchObject({
      kind: 'provision',
      instrument: { rawText: 'Constituição Sintética de 2026' },
    });
    expect(fullAnnex.contextQualifiers).toEqual([{ localKind: 'anexo', label: 'Anexo I' }]);

    const adct = parseSingle('art. 1º do ADCT');
    expect(adct.target).toMatchObject({
      kind: 'provision',
      instrument: {
        canonicalLabel: 'Ato das Disposições Constitucionais Transitórias',
      },
      path: [{ localKind: 'artigo', label: 'Art. 1º' }],
    });

    const qualified = parseSingle('art. 5º, § 2º, da Constituição Sintética de 2026');
    expect(qualified.unresolvedParts).toEqual([]);
    expect(qualified.target).toMatchObject({
      kind: 'provision',
      path: [
        { localKind: 'artigo', label: 'Art. 5º' },
        { localKind: 'paragrafo', label: '§ 2º' },
      ],
    });
  });

  it('surfaces ambiguous bare Roman numerals and unresolved parts without guessing', () => {
    const bare = parseSingle('II');
    expect(bare.resolutionState).toBe('ambiguous');
    expect(bare.ambiguityNotes.join(' ')).toMatch(/Bare Roman numeral/);

    const article = parseSingle('art. 2º, II da Constituição Sintética de 2026');
    expect(article.resolutionState).not.toBe('ambiguous');
    expect(article.target).toMatchObject({
      kind: 'provision',
      path: [
        { localKind: 'artigo', label: 'Art. 2º' },
        { localKind: 'inciso', label: 'II' },
      ],
    });

    const unknown = parseSingle('art. 5º, xyz da Lei nº 8.078');
    expect(unknown.resolutionState).toBe('partially_resolved');
    expect(unknown.unresolvedParts).toEqual(['xyz']);

    const missingInstrument = adapter.parseCitation('');
    expect(missingInstrument.references).toEqual([]);
    expect(missingInstrument.errors.length).toBeGreaterThan(0);
  });

  it('matches instrument citations and aliases across standard forms and declared aliases', () => {
    const provenance = createProvenance({
      officialSources: [],
      captures: [],
      adapter: createAdapterProvenance({
        adapterId: 'br',
        adapterVersion: '0.1.0',
        ruleIds: ['S-BR-18'],
      }),
    });
    const synthetic = createLegalInstrument({
      id: createLegalInstrumentId('instrument-synthetic'),
      localKind: 'constituicao',
      citationLabel: 'Constituição Sintética de 2026',
      aliases: [{ alias: 'CS/2026', provenance }],
      provenance,
    });
    const syntheticLabel = parseSingle('Constituição Sintética de 2026');
    const syntheticAlias = parseSingle('CS/2026');
    const cf = parseSingle('CF/1988');
    if (syntheticLabel.target.kind === 'instrument' && syntheticLabel.target.instrument) {
      expect(adapter.matchesInstrumentCitation(syntheticLabel.target.instrument, synthetic)).toBe(
        true,
      );
    }
    if (syntheticAlias.target.kind === 'instrument' && syntheticAlias.target.instrument) {
      expect(adapter.matchesInstrumentCitation(syntheticAlias.target.instrument, synthetic)).toBe(
        true,
      );
    }
    if (cf.target.kind === 'instrument' && cf.target.instrument) {
      expect(adapter.matchesInstrumentCitation(cf.target.instrument, synthetic)).toBe(false);
    }

    const realCf = createLegalInstrument({
      id: createLegalInstrumentId('instrument-cf'),
      localKind: 'constituicao',
      citationLabel: 'Constituição da República Federativa do Brasil de 1988',
      provenance,
    });
    if (cf.target.kind === 'instrument' && cf.target.instrument) {
      expect(adapter.matchesInstrumentCitation(cf.target.instrument, realCf)).toBe(true);
    }

    const adctInstrument = createLegalInstrument({
      id: createLegalInstrumentId('instrument-adct'),
      localKind: 'ato_disposicoes_constitucionais_transitorias',
      citationLabel: 'Ato das Disposições Constitucionais Transitórias',
      provenance,
    });
    const adct = parseSingle('ADCT');
    if (adct.target.kind === 'instrument' && adct.target.instrument) {
      expect(adapter.matchesInstrumentCitation(adct.target.instrument, adctInstrument)).toBe(true);
    }

    const lcInstrument = createLegalInstrument({
      id: createLegalInstrumentId('instrument-lc-95'),
      localKind: 'lei_complementar',
      citationLabel: 'Lei Complementar nº 95, de 26 de fevereiro de 1998',
      provenance,
    });
    const shortLc = parseSingle('LC 95/1998');
    if (shortLc.target.kind === 'instrument' && shortLc.target.instrument) {
      expect(adapter.matchesInstrumentCitation(shortLc.target.instrument, lcInstrument)).toBe(true);
    }
  });

  it('normalizes Provision labels for matching without altering stored labels', () => {
    expect(adapter.normalizeProvisionLabel('artigo', 'Art. 5º')).toBe(
      adapter.normalizeProvisionLabel('artigo', '5º'),
    );
    expect(adapter.normalizeProvisionLabel('paragrafo', '§ 1º')).toBe(
      adapter.normalizeProvisionLabel('paragrafo', '1º'),
    );
    expect(adapter.normalizeProvisionLabel('inciso', 'II –')).toBe(
      adapter.normalizeProvisionLabel('inciso', 'II'),
    );
    expect(adapter.normalizeProvisionLabel('alinea', 'a)')).toBe(
      adapter.normalizeProvisionLabel('alinea', 'a'),
    );
  });
});
