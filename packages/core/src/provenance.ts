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

export interface CaptureMetadata {
  readonly retrievedAt: string;
  readonly sourceUrl: string;
  readonly mediaType: string;
  readonly artefactSha256: string;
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

export function createCaptureMetadata(input: {
  readonly retrievedAt: string;
  readonly sourceUrl: string;
  readonly mediaType: string;
  readonly artefactSha256: string;
}): CaptureMetadata {
  return deepFreeze({
    retrievedAt: requireNonEmptyString(input.retrievedAt, 'retrievedAt'),
    sourceUrl: requireNonEmptyString(input.sourceUrl, 'sourceUrl'),
    mediaType: requireNonEmptyString(input.mediaType, 'mediaType'),
    artefactSha256: requireNonEmptyString(input.artefactSha256, 'artefactSha256'),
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
