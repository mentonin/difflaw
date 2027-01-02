import { deepFreeze, requireNonEmptyString } from './immutability.js';
import type { LegalInstrument, Provision, TextVersion } from './content.js';
import type { Provenance } from './provenance.js';
import type { Reference } from './references.js';
import type { TemporalAssertion } from './time.js';

export const CORE_VALIDATION_RULES = {
  duplicateProvisionIdentity: 'CORE-V-01',
  missingRequiredField: 'CORE-V-02',
  referenceStateConsistency: 'CORE-V-03',
  missingProvenance: 'CORE-V-04',
  resolvedTemporalAssertionProvenance: 'CORE-V-05',
} as const;

export type ValidationFindingLayer = 'core' | 'adapter' | 'source_conformance';
export type ValidationFindingSeverity = 'error' | 'warning' | 'info';

export interface ValidationFindingSubject {
  readonly kind: string;
  readonly ref: string;
}

export interface ValidationFinding {
  readonly captureId: string;
  readonly candidateId: string | null;
  readonly layer: ValidationFindingLayer;
  readonly ruleId: string;
  readonly severity: ValidationFindingSeverity;
  readonly message: string;
  readonly subject: ValidationFindingSubject;
  readonly resolvingEvidence: string | null;
  readonly provenance: Provenance;
}

export function createValidationFinding(input: ValidationFinding): ValidationFinding {
  return deepFreeze({
    captureId: requireNonEmptyString(input.captureId, 'captureId'),
    candidateId:
      input.candidateId === null ? null : requireNonEmptyString(input.candidateId, 'candidateId'),
    layer: input.layer,
    ruleId: requireNonEmptyString(input.ruleId, 'ruleId'),
    severity: input.severity,
    message: requireNonEmptyString(input.message, 'message'),
    subject: {
      kind: requireNonEmptyString(input.subject.kind, 'subject.kind'),
      ref: requireNonEmptyString(input.subject.ref, 'subject.ref'),
    },
    resolvingEvidence:
      input.resolvingEvidence === null
        ? null
        : requireNonEmptyString(input.resolvingEvidence, 'resolvingEvidence'),
    provenance: input.provenance,
  });
}

export interface CoreValidationInput {
  readonly captureId: string;
  readonly candidateId?: string | null;
  readonly provenance: Provenance;
  readonly legalInstrument: LegalInstrument | null;
  readonly textVersion: TextVersion;
  readonly references?: ReadonlyArray<Reference>;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function collectProvisions(
  provisions: ReadonlyArray<Provision>,
  visit: (provision: Provision, path: string) => void,
  prefix = 'provisions',
): void {
  provisions.forEach((provision, index) => {
    const path = `${prefix}[${index}]`;
    visit(provision, path);
    collectProvisions(provision.children, visit, `${path}.children`);
  });
}

function validateProvenance(
  provenance: Provenance,
  push: (ruleId: string, message: string, subject: { kind: string; ref: string }) => void,
  subjectPrefix: string,
): void {
  if (provenance.officialSources.length === 0) {
    push(CORE_VALIDATION_RULES.missingProvenance, 'Provenance has no Official source', {
      kind: 'provenance',
      ref: `${subjectPrefix}.officialSources`,
    });
  }
  if (provenance.captures.length === 0) {
    push(CORE_VALIDATION_RULES.missingProvenance, 'Provenance has no capture metadata', {
      kind: 'provenance',
      ref: `${subjectPrefix}.captures`,
    });
  }
  if (provenance.adapter.ruleIds.length === 0) {
    push(CORE_VALIDATION_RULES.missingProvenance, 'Provenance must pin adapter rule IDs', {
      kind: 'provenance',
      ref: `${subjectPrefix}.adapter`,
    });
  }
}

function validateTemporalAssertion(
  assertion: TemporalAssertion,
  subjectRef: string,
  push: (ruleId: string, message: string, subject: { kind: string; ref: string }) => void,
): void {
  if (
    assertion.resolutionState === 'resolved' &&
    (!isNonEmptyString(assertion.ruleId) || !isNonEmptyString(assertion.sourceText))
  ) {
    push(
      CORE_VALIDATION_RULES.resolvedTemporalAssertionProvenance,
      `Resolved temporal assertion "${assertion.role}" is missing a rule ID or source provenance`,
      { kind: 'temporal_assertion', ref: subjectRef },
    );
  }
  if (!assertion.provenance) {
    push(CORE_VALIDATION_RULES.missingProvenance, 'Temporal assertion has no provenance', {
      kind: 'temporal_assertion',
      ref: subjectRef,
    });
  }
}

export function validateCoreCandidate(input: CoreValidationInput): ValidationFinding[] {
  const findings: ValidationFinding[] = [];
  const push = (ruleId: string, message: string, subject: { kind: string; ref: string }) => {
    findings.push(
      createValidationFinding({
        captureId: input.captureId,
        candidateId: input.candidateId ?? null,
        layer: 'core',
        ruleId,
        severity: 'error',
        message,
        subject,
        resolvingEvidence: 'Correct the candidate so core structural invariants hold.',
        provenance: input.provenance,
      }),
    );
  };

  const seenProvisionIds = new Set<string>();
  collectProvisions(input.textVersion.provisions, (provision, path) => {
    if (seenProvisionIds.has(provision.id)) {
      push(
        CORE_VALIDATION_RULES.duplicateProvisionIdentity,
        `Provision identity occurs more than once in the Text version tree: ${provision.id}`,
        { kind: 'provision', ref: provision.id },
      );
    }
    seenProvisionIds.add(provision.id);
    if (!isNonEmptyString(provision.label)) {
      push(CORE_VALIDATION_RULES.missingRequiredField, 'Provision is missing label', {
        kind: 'provision',
        ref: path,
      });
    }
    for (const assertion of provision.temporalAssertions) {
      validateTemporalAssertion(assertion, `${path}:${assertion.role}`, push);
    }
  });

  if (input.legalInstrument) {
    validateProvenance(input.legalInstrument.provenance, push, 'legal_instrument.provenance');
  }
  validateProvenance(input.textVersion.provenance, push, 'text_version.provenance');
  for (const assertion of input.textVersion.temporalAssertions) {
    validateTemporalAssertion(assertion, `text_version:${assertion.role}`, push);
  }
  for (const [index, reference] of (input.references ?? []).entries()) {
    if (reference.resolutionState === 'resolved' && !reference.resolvedInstrumentId) {
      push(
        CORE_VALIDATION_RULES.referenceStateConsistency,
        'Resolved Reference is missing resolvedInstrumentId',
        { kind: 'reference', ref: `references[${index}]` },
      );
    }
    if (reference.resolutionState === 'retired' && reference.resolvedProvisionIds.length === 0) {
      push(
        CORE_VALIDATION_RULES.referenceStateConsistency,
        'Retired Reference is missing resolvedProvisionIds',
        { kind: 'reference', ref: `references[${index}]` },
      );
    }
    if (
      (reference.resolutionState === 'resolved' || reference.resolutionState === 'retired') &&
      !reference.resolutionProvenance
    ) {
      push(
        CORE_VALIDATION_RULES.referenceStateConsistency,
        'Resolved or retired Reference is missing resolutionProvenance',
        { kind: 'reference', ref: `references[${index}]` },
      );
    }
  }
  return findings;
}
