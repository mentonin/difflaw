import { deepFreeze, requireNonEmptyString } from './immutability.js';
import type { LegalInstrumentId, ProvisionId, TextVersionId } from './ids.js';
import type { AdapterProvenance, Provenance } from './provenance.js';
import type { LegalTimeValue } from './time.js';

export type ReferenceResolutionState =
  'resolved' | 'retired' | 'partially_resolved' | 'ambiguous' | 'unresolved';

export interface ReferenceInstrumentCitation {
  readonly rawText: string;
  readonly canonicalLabel: string | null;
}

export interface ReferencePathSegment {
  readonly localKind: string;
  readonly label: string;
}

export type ReferenceTarget =
  | {
      readonly kind: 'instrument';
      readonly instrument: ReferenceInstrumentCitation | null;
    }
  | {
      readonly kind: 'provision';
      readonly instrument: ReferenceInstrumentCitation | null;
      readonly path: ReadonlyArray<ReferencePathSegment>;
    }
  | {
      readonly kind: 'provision-subtree';
      readonly instrument: ReferenceInstrumentCitation | null;
      readonly path: ReadonlyArray<ReferencePathSegment>;
    }
  | {
      readonly kind: 'provision-range';
      readonly instrument: ReferenceInstrumentCitation | null;
      readonly parentPath: ReadonlyArray<ReferencePathSegment>;
      readonly endpointLocalKind: string;
      readonly startLabel: string;
      readonly endLabel: string;
    }
  | {
      readonly kind: 'inline-locality';
      readonly instrument: ReferenceInstrumentCitation | null;
      readonly path: ReadonlyArray<ReferencePathSegment>;
      readonly locator: string;
    };

export interface Reference {
  readonly rawCitationText: string;
  readonly target: ReferenceTarget;
  readonly contextQualifiers: ReadonlyArray<ReferencePathSegment>;
  readonly versionQualifier: string | null;
  readonly timeQualifier: LegalTimeValue | null;
  readonly unresolvedParts: ReadonlyArray<string>;
  readonly ambiguityNotes: ReadonlyArray<string>;
  readonly resolutionState: ReferenceResolutionState;
  readonly parseProvenance: AdapterProvenance;
  readonly resolutionProvenance: Provenance | null;
  readonly resolvedInstrumentId: LegalInstrumentId | null;
  readonly resolvedProvisionIds: ReadonlyArray<ProvisionId>;
  readonly resolvedTextVersionId: TextVersionId | null;
}

function validateTarget(target: ReferenceTarget): ReferenceTarget {
  switch (target.kind) {
    case 'instrument':
      return target;
    case 'provision':
    case 'provision-subtree':
      if (target.path.length === 0) {
        throw new Error(`${target.kind} Reference target requires a Provision path`);
      }
      return target;
    case 'provision-range':
      if (
        !target.endpointLocalKind.trim() ||
        !target.startLabel.trim() ||
        !target.endLabel.trim()
      ) {
        throw new Error('provision-range Reference target requires endpoint kind and labels');
      }
      return target;
    case 'inline-locality':
      if (target.path.length === 0) {
        throw new Error('inline-locality Reference target requires a Provision path');
      }
      return target;
  }
}

export function createReference(input: {
  readonly rawCitationText: string;
  readonly target: ReferenceTarget;
  readonly contextQualifiers?: ReadonlyArray<ReferencePathSegment>;
  readonly versionQualifier?: string | null;
  readonly timeQualifier?: LegalTimeValue | null;
  readonly unresolvedParts?: ReadonlyArray<string>;
  readonly ambiguityNotes?: ReadonlyArray<string>;
  readonly resolutionState: ReferenceResolutionState;
  readonly parseProvenance: AdapterProvenance;
  readonly resolutionProvenance?: Provenance | null;
  readonly resolvedInstrumentId?: LegalInstrumentId | null;
  readonly resolvedProvisionIds?: ReadonlyArray<ProvisionId>;
  readonly resolvedTextVersionId?: TextVersionId | null;
}): Reference {
  const rawCitationText = requireNonEmptyString(input.rawCitationText, 'rawCitationText');
  const target = validateTarget(input.target);
  const resolutionState = input.resolutionState;
  const resolvedInstrumentId = input.resolvedInstrumentId ?? null;
  const resolvedProvisionIds = [...(input.resolvedProvisionIds ?? [])];
  if ((resolutionState === 'resolved' || resolutionState === 'retired') && !resolvedInstrumentId) {
    throw new Error(`${resolutionState} Reference requires a resolved Legal instrument identity`);
  }
  if (resolutionState === 'retired' && resolvedProvisionIds.length === 0) {
    throw new Error('retired Reference requires at least one resolved Provision identity');
  }
  if (
    (resolutionState === 'resolved' || resolutionState === 'retired') &&
    !input.resolutionProvenance
  ) {
    throw new Error(`${resolutionState} Reference requires resolution provenance`);
  }
  const contextQualifiers = [...(input.contextQualifiers ?? [])].map((qualifier) =>
    deepFreeze({
      localKind: requireNonEmptyString(qualifier.localKind, 'contextQualifier.localKind'),
      label: requireNonEmptyString(qualifier.label, 'contextQualifier.label'),
    }),
  );
  const unresolvedParts = [...(input.unresolvedParts ?? [])].map((part) =>
    requireNonEmptyString(part, 'unresolvedParts item'),
  );
  const ambiguityNotes = [...(input.ambiguityNotes ?? [])].map((note) =>
    requireNonEmptyString(note, 'ambiguityNotes item'),
  );
  return deepFreeze({
    rawCitationText,
    target,
    contextQualifiers,
    versionQualifier: input.versionQualifier ?? null,
    timeQualifier: input.timeQualifier ?? null,
    unresolvedParts,
    ambiguityNotes,
    resolutionState,
    parseProvenance: input.parseProvenance,
    resolutionProvenance: input.resolutionProvenance ?? null,
    resolvedInstrumentId,
    resolvedProvisionIds,
    resolvedTextVersionId: input.resolvedTextVersionId ?? null,
  });
}

export function createReferenceInstrumentCitation(input: {
  readonly rawText: string;
  readonly canonicalLabel?: string | null;
}): ReferenceInstrumentCitation {
  return deepFreeze({
    rawText: requireNonEmptyString(input.rawText, 'instrumentCitation.rawText'),
    canonicalLabel: input.canonicalLabel ?? null,
  });
}
