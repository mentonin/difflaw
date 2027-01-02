import type {
  Assumption,
  CalendarDate,
  CaptureMetadata,
  EditorialStatus,
  IdMinter,
  LegalInstrument,
  LegalInstrumentId,
  OfficialSource,
  QueryPosition,
  Reference,
  ReferenceInstrumentCitation,
  TemporalResolutionState,
  TextVersion,
} from '@difflaw/core';

export * from './calendar-date.js';

export interface AdapterManifest {
  readonly adapterId: string;
  readonly adapterVersion: string;
  readonly capabilities: ReadonlyArray<string>;
  readonly ruleIds: ReadonlyArray<string>;
}

export interface SourceArtefactSnapshot {
  readonly bytes: Uint8Array;
  readonly sha256: string;
  readonly mediaType: string;
  readonly source: OfficialSource;
  readonly capture: CaptureMetadata;
}

export type SourceRole =
  | 'official_publication'
  | 'official_historical_collection'
  | 'official_compilation'
  | 'official_metadata_index'
  | 'third_party_index'
  | 'unknown';

export type CorrectionClassificationKind =
  'non_legal_correction' | 'legal_change_candidate' | 'unresolved';

export interface CorrectionClassification {
  readonly kind: string;
  readonly policyRuleId: string;
  readonly classification: CorrectionClassificationKind;
  readonly emitsCorrectedTextVersion: boolean;
  readonly detail: string;
}

export interface SourceClassification {
  readonly recognised: boolean;
  readonly sourceRole: SourceRole;
  readonly artefactKind: string;
  readonly editorialStatus: EditorialStatus | null;
  readonly supportsExtraction: boolean;
  readonly correction: CorrectionClassification | null;
  readonly ruleIds: ReadonlyArray<string>;
  readonly detail: string;
}

export interface CorrectionClassificationContext {
  readonly kind: string;
  readonly correctsCaptureId: string;
  readonly sourceBasis: string | null;
  readonly originalCaptureFound: boolean;
  readonly originalPublicationDate: CalendarDate | null;
  readonly originalCommencementDate: CalendarDate | null;
  readonly originalCommencementResolution: TemporalResolutionState | null;
  readonly originalTextVersionId: string | null;
  readonly originalLegalInstrumentId: string | null;
}

export interface SourceClassificationContext {
  readonly correction?: CorrectionClassificationContext;
}

export type FindingSeverity = 'error' | 'warning' | 'info';
export type AdapterFindingLayer = 'adapter' | 'source_conformance';

export interface FindingSubject {
  readonly kind: string;
  readonly ref: string;
}

export interface AdapterFinding {
  readonly layer: AdapterFindingLayer;
  readonly ruleId: string;
  readonly severity: FindingSeverity;
  readonly message: string;
  readonly subject: FindingSubject;
  readonly resolvingEvidence: string | null;
}

export interface ExtractionOptions {
  readonly ids: IdMinter;
  readonly correction?: {
    readonly kind: string;
    readonly originalLegalInstrumentId: LegalInstrumentId;
  };
}

export interface ExtractionCandidate {
  readonly legalInstrument: LegalInstrument | null;
  readonly textVersion: TextVersion;
  readonly ruleIds: ReadonlyArray<string>;
}

export interface ExtractionResult {
  readonly candidate: ExtractionCandidate | null;
  readonly findings: ReadonlyArray<AdapterFinding>;
  readonly ruleIds: ReadonlyArray<string>;
}

export interface CandidateValidationInput {
  readonly captureId: string;
  readonly snapshot: SourceArtefactSnapshot;
  readonly classification: SourceClassification;
  readonly classificationContext: SourceClassificationContext;
  readonly candidate: ExtractionCandidate | null;
  readonly extractionFindings: ReadonlyArray<AdapterFinding>;
}

export interface CitationPathSegment {
  readonly localKind: string;
  readonly label: string;
}

export type CitationTarget =
  | {
      readonly kind: 'instrument';
      readonly instrumentCitationLabel: string;
    }
  | {
      readonly kind: 'provision';
      readonly instrumentCitationLabel: string | null;
      readonly provisionPath: ReadonlyArray<CitationPathSegment>;
      readonly contextQualifiers?: ReadonlyArray<CitationPathSegment>;
    }
  | {
      readonly kind: 'provision-range';
      readonly instrumentCitationLabel: string | null;
      readonly parentPath: ReadonlyArray<CitationPathSegment>;
      readonly endpointLocalKind: string;
      readonly startLabel: string;
      readonly endLabel: string;
      readonly contextQualifiers?: ReadonlyArray<CitationPathSegment>;
    };

export interface ParsedCitation {
  readonly references: ReadonlyArray<Reference>;
  readonly errors: ReadonlyArray<string>;
  readonly ruleIds: ReadonlyArray<string>;
}

export interface ExpandedQueryPosition {
  readonly expanded: QueryPosition;
  readonly assumptions: ReadonlyArray<Assumption>;
}

export interface LegalSystemAdapter {
  readonly manifest: AdapterManifest;
  classifySourceArtefact(
    artefact: SourceArtefactSnapshot,
    context?: SourceClassificationContext,
  ): SourceClassification;
  extractTextVersion(
    artefact: SourceArtefactSnapshot,
    options: ExtractionOptions,
  ): ExtractionResult;
  validateCandidate(input: CandidateValidationInput): ReadonlyArray<AdapterFinding>;
  renderCitation(target: CitationTarget): string;
  parseCitation(rawCitationText: string): ParsedCitation;
  matchesInstrumentCitation(
    citation: ReferenceInstrumentCitation,
    instrument: LegalInstrument,
  ): boolean;
  normalizeProvisionLabel(localKind: string, label: string): string;
  expandQueryPosition(queryPosition: QueryPosition): ExpandedQueryPosition;
}

export interface AdapterRegistry {
  getAdapter(adapterId: string): LegalSystemAdapter | null;
}

export function createAdapterRegistry(
  adapters: ReadonlyArray<LegalSystemAdapter>,
): AdapterRegistry {
  const byId = new Map(adapters.map((adapter) => [adapter.manifest.adapterId, adapter]));
  return { getAdapter: (adapterId) => byId.get(adapterId) ?? null };
}
