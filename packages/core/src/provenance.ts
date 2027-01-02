import { deepFreeze, requireNonEmptyString } from './immutability.js';
import type { CalendarDate, LegalTimeValue } from './time.js';

export interface OfficialSource {
  readonly id: string;
  readonly name: string;
  readonly issuingBody: string;
  readonly publicationReference: string;
  readonly publicationDate: CalendarDate | null;
  readonly edition: string | null;
  readonly section: string | null;
  readonly page: string | null;
}

export interface ExtractionTooling {
  readonly name: string;
  readonly version: string;
}

export interface CaptureCorrectionReference {
  readonly kind: string;
  readonly correctsCaptureId: string;
  readonly sourceBasis: string | null;
}

export interface CaptureMetadata {
  readonly retrievedAt: string;
  readonly origin: string;
  readonly mediaType: string;
  readonly artefactSha256: string;
  readonly extractionTooling: ExtractionTooling;
  readonly authenticityNotes: ReadonlyArray<string>;
  readonly ocrNotes: ReadonlyArray<string>;
  readonly accessWarnings: ReadonlyArray<string>;
  readonly declaredAliases: ReadonlyArray<string>;
  readonly correction: CaptureCorrectionReference | null;
}

export interface AdapterProvenance {
  readonly adapterId: string;
  readonly adapterVersion: string;
  readonly ruleIds: ReadonlyArray<string>;
}

export interface Provenance {
  readonly officialSources: ReadonlyArray<OfficialSource>;
  readonly captures: ReadonlyArray<CaptureMetadata>;
  readonly adapter: AdapterProvenance;
}

function stringArray(
  value: ReadonlyArray<string> | undefined,
  label: string,
): ReadonlyArray<string> {
  return [...(value ?? [])].map((entry) => requireNonEmptyString(entry, label));
}

export function createOfficialSource(input: {
  readonly id: string;
  readonly name: string;
  readonly issuingBody: string;
  readonly publicationReference: string;
  readonly publicationDate?: CalendarDate | null;
  readonly edition?: string | null;
  readonly section?: string | null;
  readonly page?: string | null;
}): OfficialSource {
  return deepFreeze({
    id: requireNonEmptyString(input.id, 'id'),
    name: requireNonEmptyString(input.name, 'name'),
    issuingBody: requireNonEmptyString(input.issuingBody, 'issuingBody'),
    publicationReference: requireNonEmptyString(input.publicationReference, 'publicationReference'),
    publicationDate: input.publicationDate ?? null,
    edition: input.edition ?? null,
    section: input.section ?? null,
    page: input.page ?? null,
  });
}

export function createExtractionTooling(input: {
  readonly name: string;
  readonly version: string;
}): ExtractionTooling {
  return deepFreeze({
    name: requireNonEmptyString(input.name, 'extractionTooling.name'),
    version: requireNonEmptyString(input.version, 'extractionTooling.version'),
  });
}

export function createCaptureCorrectionReference(input: {
  readonly kind: string;
  readonly correctsCaptureId: string;
  readonly sourceBasis?: string | null;
}): CaptureCorrectionReference {
  return deepFreeze({
    kind: requireNonEmptyString(input.kind, 'correction.kind'),
    correctsCaptureId: requireNonEmptyString(
      input.correctsCaptureId,
      'correction.correctsCaptureId',
    ),
    sourceBasis:
      input.sourceBasis === undefined || input.sourceBasis === null
        ? null
        : requireNonEmptyString(input.sourceBasis, 'correction.sourceBasis'),
  });
}

export function createCaptureMetadata(input: {
  readonly retrievedAt: string;
  readonly origin: string;
  readonly mediaType: string;
  readonly artefactSha256: string;
  readonly extractionTooling: ExtractionTooling;
  readonly authenticityNotes?: ReadonlyArray<string>;
  readonly ocrNotes?: ReadonlyArray<string>;
  readonly accessWarnings?: ReadonlyArray<string>;
  readonly declaredAliases?: ReadonlyArray<string>;
  readonly correction?: CaptureCorrectionReference | null;
}): CaptureMetadata {
  return deepFreeze({
    retrievedAt: requireNonEmptyString(input.retrievedAt, 'retrievedAt'),
    origin: requireNonEmptyString(input.origin, 'origin'),
    mediaType: requireNonEmptyString(input.mediaType, 'mediaType'),
    artefactSha256: requireNonEmptyString(input.artefactSha256, 'artefactSha256'),
    extractionTooling: createExtractionTooling(input.extractionTooling),
    authenticityNotes: stringArray(input.authenticityNotes, 'authenticityNotes item'),
    ocrNotes: stringArray(input.ocrNotes, 'ocrNotes item'),
    accessWarnings: stringArray(input.accessWarnings, 'accessWarnings item'),
    declaredAliases: stringArray(input.declaredAliases, 'declaredAliases item'),
    correction: input.correction ? createCaptureCorrectionReference(input.correction) : null,
  });
}

export function createAdapterProvenance(input: {
  readonly adapterId: string;
  readonly adapterVersion: string;
  readonly ruleIds: ReadonlyArray<string>;
}): AdapterProvenance {
  return deepFreeze({
    adapterId: requireNonEmptyString(input.adapterId, 'adapterId'),
    adapterVersion: requireNonEmptyString(input.adapterVersion, 'adapterVersion'),
    ruleIds: [...input.ruleIds].map((ruleId) => requireNonEmptyString(ruleId, 'ruleId')),
  });
}

export function createProvenance(input: {
  readonly officialSources: ReadonlyArray<OfficialSource>;
  readonly captures: ReadonlyArray<CaptureMetadata>;
  readonly adapter: AdapterProvenance;
}): Provenance {
  return deepFreeze({
    officialSources: [...input.officialSources],
    captures: [...input.captures],
    adapter: input.adapter,
  });
}

export interface CoverageGap {
  readonly description: string;
  readonly provenance: Provenance;
}

export type LegalTimeRange =
  | { readonly kind: 'all-time' }
  | {
      readonly kind: 'bounded';
      readonly start: LegalTimeValue | null;
      readonly end: LegalTimeValue | null;
    };

export interface CoverageDeclaration {
  readonly legalInstrumentIds: ReadonlyArray<string>;
  readonly legalTimeRange: LegalTimeRange;
  readonly declaredGaps: ReadonlyArray<CoverageGap>;
  readonly provenance: Provenance;
}

export interface Coverage {
  readonly declared: boolean;
  readonly hasGaps: boolean;
  readonly gaps: ReadonlyArray<CoverageGap>;
  readonly provenance: Provenance | null;
}

export function createCoverageDeclaration(input: {
  readonly legalInstrumentIds: ReadonlyArray<string>;
  readonly legalTimeRange: LegalTimeRange;
  readonly declaredGaps: ReadonlyArray<CoverageGap>;
  readonly provenance: Provenance;
}): CoverageDeclaration {
  return deepFreeze({
    legalInstrumentIds: [...input.legalInstrumentIds],
    legalTimeRange: input.legalTimeRange,
    declaredGaps: [...input.declaredGaps],
    provenance: input.provenance,
  });
}
