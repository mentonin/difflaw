import type { Provision, TextVersion } from '@difflaw/core';
import type {
  AdapterFinding,
  AdapterFindingLayer,
  CandidateValidationInput,
  FindingSeverity,
} from '@difflaw/adapter-contract';
import { normalizeBrazilianProvisionLabel } from './parse.js';

const KNOWN_LOCAL_KINDS = new Set([
  'constituicao',
  'ato_disposicoes_constitucionais_transitorias',
  'emenda_constitucional',
  'emenda_constitucional_revisao',
  'lei_complementar',
  'lei_delegada',
  'decreto_lei',
  'decreto_legislativo',
  'medida_provisoria',
  'lei_ordinaria',
  'decreto',
  'resolucao',
  'regimento',
  'regulamento',
  'portaria',
  'instrucao_normativa',
]);

const CONTAINER_KINDS = new Set([
  'capitulo',
  'titulo',
  'secao',
  'subsecao',
  'parte',
  'livro',
  'anexo',
  'apendice',
  'unidade_generica',
]);

const CHILD_KINDS: Readonly<Record<string, ReadonlySet<string>>> = {
  artigo: new Set(['paragrafo', 'inciso', 'alinea', 'item', 'subitem']),
  paragrafo: new Set(['inciso', 'alinea', 'item', 'subitem']),
  inciso: new Set(['alinea', 'item', 'subitem']),
  alinea: new Set(['item', 'subitem']),
  item: new Set(['subitem']),
};

function finding(
  layer: AdapterFindingLayer,
  ruleId: string,
  severity: FindingSeverity,
  message: string,
  subject: { readonly kind: string; readonly ref: string },
  resolvingEvidence: string | null,
): AdapterFinding {
  return { layer, ruleId, severity, message, subject, resolvingEvidence };
}

function walkProvisions(
  provisions: ReadonlyArray<Provision>,
  visit: (provision: Provision, parentLocalKind: string | null, path: string) => void,
  parentLocalKind: string | null = null,
  prefix = 'provisions',
): void {
  provisions.forEach((provision, index) => {
    const path = `${prefix}[${index}]`;
    visit(provision, parentLocalKind, path);
    walkProvisions(provision.children, visit, provision.localKind, `${path}.children`);
  });
}

function checkStructure(textVersion: TextVersion, findings: AdapterFinding[]): void {
  const checkSiblings = (provisions: ReadonlyArray<Provision>, pathPrefix: string) => {
    const seen = new Map<string, number>();
    provisions.forEach((provision, index) => {
      const normalized = normalizeBrazilianProvisionLabel(provision.localKind, provision.label);
      const key = `${provision.localKind}|${normalized}`;
      const previous = seen.get(key);
      if (previous !== undefined) {
        findings.push(
          finding(
            'adapter',
            'V-BR-R04',
            'warning',
            `Duplicate sibling Provision label "${provision.label}" in the same scope`,
            { kind: 'provision', ref: `${pathPrefix}[${index}]` },
            'Official source clarifying whether the duplicate label is intentional or a source defect.',
          ),
        );
      } else {
        seen.set(key, index);
      }
      checkSiblings(provision.children, `${pathPrefix}[${index}].children`);
    });
  };
  checkSiblings(textVersion.provisions, 'provisions');

  walkProvisions(textVersion.provisions, (provision, parentLocalKind, path) => {
    if (parentLocalKind === null) {
      if (!CONTAINER_KINDS.has(provision.localKind) && provision.localKind !== 'artigo') {
        findings.push(
          finding(
            'adapter',
            'V-BR-R03',
            'warning',
            `Unexpected root Provision kind "${provision.localKind}"`,
            { kind: 'provision', ref: `${path}:${provision.label}` },
            'Official source structure that establishes a declared root Provision kind.',
          ),
        );
      }
      return;
    }
    const allowed = CONTAINER_KINDS.has(parentLocalKind)
      ? new Set([...CONTAINER_KINDS, 'artigo'])
      : CHILD_KINDS[parentLocalKind];
    if (!allowed) {
      findings.push(
        finding(
          'adapter',
          'V-BR-R03',
          'warning',
          `Provision kind "${provision.localKind}" appears under leaf kind "${parentLocalKind}"`,
          { kind: 'provision', ref: `${path}:${provision.label}` },
          'Official source nested structure that explains this deviation from ordinary nesting.',
        ),
      );
      return;
    }
    if (!allowed.has(provision.localKind)) {
      findings.push(
        finding(
          'adapter',
          'V-BR-R03',
          'warning',
          `Provision kind "${provision.localKind}" does not conform to ordinary nesting under "${parentLocalKind}"`,
          { kind: 'provision', ref: `${path}:${provision.label}` },
          'Official source nested structure or a later adapter profile declaring this nesting.',
        ),
      );
    }
  });
}

export function validateBrazilianCandidate(input: CandidateValidationInput): AdapterFinding[] {
  const { classification, classificationContext, candidate, snapshot } = input;
  const findings: AdapterFinding[] = [];

  if (!classification.recognised) {
    findings.push(
      finding(
        'adapter',
        'V-BR-R01',
        'error',
        `Source artefact was not recognised by the Brazilian adapter: ${classification.detail}`,
        { kind: 'capture', ref: input.captureId },
        'A source artefact in a supported official format and declared instrument kind.',
      ),
    );
    return findings;
  }

  // V-BR-R21: capture bytes and metadata must describe the same immutable artefact.
  if (snapshot.capture.artefactSha256 !== snapshot.sha256) {
    findings.push(
      finding(
        'source_conformance',
        'V-BR-R21',
        'error',
        'Capture metadata checksum does not match the raw artefact bytes',
        { kind: 'capture', ref: input.captureId },
        'Capture metadata and raw bytes for the same immutable source artefact.',
      ),
    );
  }

  if (
    classification.sourceRole === 'official_compilation' ||
    classification.editorialStatus?.coreStatus === 'official_compiled_text'
  ) {
    findings.push(
      finding(
        'source_conformance',
        'V-BR-R11',
        'warning',
        'Official compiled/consolidated source is not enacted text, not a Legal change, and produces no Text version.',
        { kind: 'capture', ref: input.captureId },
        'A certified enacted publication if an enacted Text version is intended.',
      ),
    );
    if (candidate) {
      findings.push(
        finding(
          'source_conformance',
          'V-BR-R10',
          'error',
          'Compiled/consolidated source must not be emitted as an enacted Text version',
          { kind: 'candidate', ref: input.captureId },
          'Use the certified official enacted publication as the source of an enacted Text version.',
        ),
      );
    }
    return findings;
  }

  if (classification.correction) {
    const correction = classification.correction;
    if (correction.policyRuleId === 'E-BR-R07') {
      findings.push(
        finding(
          'source_conformance',
          'V-BR-R17',
          'warning',
          `Official correction/republication classification is unresolved: ${correction.detail}`,
          { kind: 'capture', ref: input.captureId },
          'Source-backed correction timing, original publication/commencement evidence, and official act intent.',
        ),
      );
    } else if (correction.policyRuleId === 'E-BR-R08') {
      findings.push(
        finding(
          'source_conformance',
          'V-BR-R17',
          'warning',
          'Errata or web-page fix is source/editorial metadata, not an official correction or Legal change.',
          { kind: 'capture', ref: input.captureId },
          'An official act or publication establishing a correction.',
        ),
      );
    } else if (
      !classificationContext.correction?.originalCaptureFound ||
      !classificationContext.correction.originalTextVersionId ||
      !classificationContext.correction.originalLegalInstrumentId
    ) {
      findings.push(
        finding(
          'source_conformance',
          'V-BR-R17',
          'error',
          'Official correction/republication is missing its linked original capture and appended Text version',
          { kind: 'capture', ref: input.captureId },
          'The original capture ID with appended Text version records, plus the operator-supplied correction relation.',
        ),
      );
    }
    if (correction.emitsCorrectedTextVersion && !candidate) {
      findings.push(
        finding(
          'source_conformance',
          'V-BR-R17',
          'error',
          'Official corrected publication must emit a distinct corrected Text version',
          { kind: 'capture', ref: input.captureId },
          'A parseable corrected official publication preserving the original Text version.',
        ),
      );
    }
  }

  if (!candidate) {
    if (classification.supportsExtraction && input.extractionFindings.length === 0) {
      findings.push(
        finding(
          'adapter',
          'V-BR-R01',
          'error',
          'Source artefact was recognised but no extractable candidate was produced',
          { kind: 'capture', ref: input.captureId },
          'A source artefact whose structure yields a provenance-bearing candidate or explicit findings.',
        ),
      );
    }
    return findings;
  }

  const textVersion = candidate.textVersion;
  const provenance = textVersion.provenance;

  // V-BR-R09: provenance and Editorial status.
  if (
    provenance.officialSources.length === 0 ||
    provenance.captures.length === 0 ||
    provenance.adapter.ruleIds.length === 0
  ) {
    findings.push(
      finding(
        'source_conformance',
        'V-BR-R09',
        'error',
        'Text version is missing required provenance or Editorial status',
        { kind: 'text_version', ref: textVersion.id },
        'Official source identity, capture provenance, adapter rules, and Editorial status.',
      ),
    );
  }

  // V-BR-R10: enacted source rule.
  if (
    textVersion.editorialStatus?.coreStatus === 'enacted_text' &&
    classification.sourceRole !== 'official_publication'
  ) {
    findings.push(
      finding(
        'source_conformance',
        'V-BR-R10',
        'error',
        'Enacted Text version does not originate from an official enacted publication',
        { kind: 'text_version', ref: textVersion.id },
        'A certified official enacted publication artefact.',
      ),
    );
  }
  // V-BR-R24: pinned adapter rule versions.
  if (
    classification.ruleIds.length === 0 ||
    candidate.ruleIds.length === 0 ||
    provenance.adapter.ruleIds.length === 0
  ) {
    findings.push(
      finding(
        'source_conformance',
        'V-BR-R24',
        'error',
        'Adapter rule IDs are not pinned on classification, extraction, and validation provenance',
        { kind: 'text_version', ref: textVersion.id },
        'Reproducible adapter ID/version and rule IDs pinned on classification, extraction, and validation.',
      ),
    );
  }

  if (candidate.legalInstrument) {
    const instrument = candidate.legalInstrument;
    // V-BR-R01: instrument local kind vocabulary.
    if (
      !KNOWN_LOCAL_KINDS.has(instrument.localKind) ||
      instrument.localKind === 'unidade_generica'
    ) {
      findings.push(
        finding(
          'adapter',
          'V-BR-R01',
          'warning',
          `Instrument local kind "${instrument.localKind}" is not an evidenced Brazilian adapter kind`,
          { kind: 'legal_instrument', ref: instrument.citationLabel },
          'A source epigraph/heading or other official source evidence establishing the instrument kind.',
        ),
      );
    }
    // V-BR-R02: citation label shape.
    if (
      !instrument.citationLabel.trim() ||
      ([
        'lei_ordinaria',
        'lei_complementar',
        'decreto',
        'emenda_constitucional',
        'medida_provisoria',
      ].includes(instrument.localKind) &&
        !/\d/.test(instrument.citationLabel))
    ) {
      findings.push(
        finding(
          'adapter',
          'V-BR-R02',
          'warning',
          `Instrument citation label "${instrument.citationLabel}" lacks required type, number, or date detail`,
          { kind: 'legal_instrument', ref: instrument.id },
          'Official epigraph/metadata carrying the complete type, number, and date label.',
        ),
      );
    }
  }

  checkStructure(textVersion, findings);
  return findings;
}
