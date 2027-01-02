import type {
  Assumption,
  CaptureMetadata,
  EditorialStatus,
  IdMinter,
  LegalInstrument,
  OfficialSource,
  QueryPosition,
  Reference,
  ReferenceInstrumentCitation,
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
  readonly declaredAliases?: ReadonlyArray<string>;
}

export interface SourceClassification {
  readonly recognised: boolean;
  readonly editorialStatus: EditorialStatus | null;
  readonly ruleIds: ReadonlyArray<string>;
  readonly detail: string;
}

export interface ExtractionOptions {
  readonly ids: IdMinter;
}

export interface ExtractedTextVersion {
  readonly legalInstrument: LegalInstrument;
  readonly textVersion: TextVersion;
  readonly ruleIds: ReadonlyArray<string>;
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
  classifySourceArtefact(artefact: SourceArtefactSnapshot): SourceClassification;
  extractTextVersion(
    artefact: SourceArtefactSnapshot,
    options: ExtractionOptions,
  ): ExtractedTextVersion;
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
