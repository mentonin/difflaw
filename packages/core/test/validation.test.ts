import { describe, expect, it } from 'vitest';
import {
  createAdapterProvenance,
  createCalendarDate,
  createCaptureMetadata,
  createEditorialStatus,
  createLegalInstrument,
  createLegalInstrumentId,
  createParagraphBlock,
  createProvenance,
  createProvision,
  createProvisionId,
  createTemporalAssertion,
  createTextVersion,
  createTextVersionId,
  CORE_VALIDATION_RULES,
  validateCoreCandidate,
  type Reference,
  type TextVersion,
} from '../src/index.js';

function validProvenance() {
  return createProvenance({
    officialSources: [
      {
        id: 'source-1',
        name: 'Diário Oficial Sintético',
        issuingBody: 'Imprensa Nacional Sintética',
        publicationReference: 'Edição 001',
        publicationDate: createCalendarDate(2026, 1, 15),
        edition: '001',
        section: '1',
        page: '1',
      },
    ],
    captures: [
      createCaptureMetadata({
        retrievedAt: '2026-01-15T12:00:00.000Z',
        origin: 'https://synthetic.invalid/dou/001',
        mediaType: 'text/html',
        artefactSha256: 'a'.repeat(64),
        extractionTooling: { name: 'difflaw-html-extractor', version: '0.1.0' },
      }),
    ],
    adapter: createAdapterProvenance({
      adapterId: 'br',
      adapterVersion: '0.1.0',
      ruleIds: ['T-BR-02', 'T-BR-03'],
    }),
  });
}

function validCandidate() {
  const provenance = validProvenance();
  const legalInstrument = createLegalInstrument({
    id: createLegalInstrumentId('instrument-1'),
    localKind: 'constituicao',
    citationLabel: 'Constituição Sintética de 2026',
    provenance,
  });
  const provision = createProvision({
    id: createProvisionId('provision-1'),
    localKind: 'artigo',
    label: 'Art. 1º',
    blocks: [createParagraphBlock('Texto de exemplo.')],
    children: [],
  });
  const textVersion = createTextVersion({
    id: createTextVersionId('version-1'),
    legalInstrumentId: legalInstrument.id,
    editorialStatus: createEditorialStatus({
      localStatus: 'publicacao_original_enacted',
      coreStatus: 'enacted_text',
      sourceLabel: 'Publicação Original',
    }),
    provisions: [provision],
    temporalAssertions: [
      createTemporalAssertion({
        role: 'publication',
        value: createCalendarDate(2026, 1, 15),
        resolutionState: 'resolved',
        ruleId: 'T-BR-03',
        sourceText: '15/01/2026',
        provenance,
      }),
    ],
    provenance,
  });
  return { provenance, legalInstrument, textVersion };
}

function subjectKinds(findings: ReadonlyArray<{ ruleId: string; subject: { kind: string } }>) {
  return findings.map((finding) => `${finding.ruleId}:${finding.subject.kind}`);
}

describe('core structural validation findings', () => {
  it('accepts a structurally conformant candidate with no findings', () => {
    const { provenance, legalInstrument, textVersion } = validCandidate();
    expect(
      validateCoreCandidate({
        captureId: 'capture-1',
        provenance,
        legalInstrument,
        textVersion,
      }),
    ).toEqual([]);
  });

  it('reports core findings with stable rule IDs, layer, and severity', () => {
    const { provenance, legalInstrument, textVersion } = validCandidate();
    const duplicateProvision = {
      ...textVersion.provisions[0],
      children: [textVersion.provisions[0]],
    };
    const broken = {
      ...textVersion,
      provisions: [duplicateProvision],
      temporalAssertions: [
        createTemporalAssertion({
          role: 'commencement',
          value: createCalendarDate(2026, 1, 20),
          resolutionState: 'resolved',
          ruleId: null,
          sourceText: null,
          provenance,
        }),
      ],
    } as unknown as TextVersion;
    const findings = validateCoreCandidate({
      captureId: 'capture-1',
      candidateId: 'candidate-1',
      provenance,
      legalInstrument,
      textVersion: broken,
      references: [
        {
          resolutionState: 'resolved',
          resolvedInstrumentId: null,
          resolvedProvisionIds: [],
          resolutionProvenance: null,
        } as unknown as Reference,
      ],
    });
    expect(findings.length).toBeGreaterThanOrEqual(3);
    expect(subjectKinds(findings)).toEqual(
      expect.arrayContaining([
        `${CORE_VALIDATION_RULES.duplicateProvisionIdentity}:provision`,
        `${CORE_VALIDATION_RULES.resolvedTemporalAssertionProvenance}:temporal_assertion`,
        `${CORE_VALIDATION_RULES.referenceStateConsistency}:reference`,
      ]),
    );
    for (const finding of findings) {
      expect(finding.layer).toBe('core');
      expect(finding.severity).toBe('error');
      expect(finding.candidateId).toBe('candidate-1');
      expect(finding.provenance).toBeTruthy();
    }
  });

  it('reports missing provenance and missing required fields', () => {
    const { legalInstrument, textVersion } = validCandidate();
    const missingProvenance = {
      ...validProvenance(),
      officialSources: [],
      captures: [],
      adapter: { adapterId: 'br', adapterVersion: '0.1.0', ruleIds: [] },
    };
    const findings = validateCoreCandidate({
      captureId: 'capture-1',
      provenance: missingProvenance,
      legalInstrument,
      textVersion: {
        ...textVersion,
        provenance: missingProvenance,
        provisions: [
          {
            ...textVersion.provisions[0],
            label: '   ',
          },
        ],
      } as TextVersion,
    });
    expect(subjectKinds(findings)).toEqual(
      expect.arrayContaining([
        `${CORE_VALIDATION_RULES.missingProvenance}:provenance`,
        `${CORE_VALIDATION_RULES.missingRequiredField}:provision`,
      ]),
    );
  });
});
