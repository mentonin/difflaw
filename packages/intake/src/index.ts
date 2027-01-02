import { readFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import {
  canonicalJson,
  createAdapterProvenance,
  createCaptureMetadata,
  createCoverageDeclaration,
  createOfficialSource,
  RECORD_KINDS,
  RECORD_SCHEMA_VERSION,
  type CalendarDate,
  type CoverageDeclaration,
  type IdMinter,
  type LegalInstrument,
  type TextVersion,
} from '@difflaw/core';
import {
  parseIsoDateOnly,
  type LegalSystemAdapter,
  type SourceArtefactSnapshot,
} from '@difflaw/adapter-contract';
import {
  sha256Hex,
  type ArtefactStore,
  type AuthoritativeRecordStore,
  type CaptureDraft,
} from '@difflaw/store';

interface FixtureManifest {
  readonly fixture: string;
  readonly rawFile: string;
  readonly source: {
    readonly id: string;
    readonly name: string;
    readonly issuingBody: string;
    readonly publicationReference: string;
    readonly publicationDate?: string;
    readonly edition?: string;
    readonly section?: string;
    readonly page?: string;
  };
  readonly capture: {
    readonly retrievedAt: string;
    readonly sourceUrl: string;
    readonly mediaType: string;
    readonly sha256: string;
  };
  readonly aliases?: ReadonlyArray<string>;
  readonly adapter: { readonly adapterId: string; readonly adapterVersion: string };
  readonly classification: { readonly editorialStatusLocal: string; readonly coreStatus: string };
  readonly temporal: {
    readonly enactment: string;
    readonly publication: string;
    readonly commencement: string;
  };
  readonly coverage: {
    readonly legalTimeRange: string;
    readonly declaredGaps: ReadonlyArray<unknown>;
  };
}

export interface FixtureIngestResult {
  readonly fixture: string;
  readonly alreadyIngested: boolean;
  readonly instrumentCitationLabel: string;
  readonly legalInstrumentId: string;
  readonly legalInstrumentRecordId: string;
  readonly textVersionId: string;
  readonly textVersionRecordId: string;
  readonly coverageDeclarationRecordId: string;
  readonly captureId: string;
  readonly appendedRecordCounts: {
    readonly legal_instrument: number;
    readonly text_version: number;
    readonly coverage_declaration: number;
  };
}

export interface IntakeService {
  ingestFixtureDirectory(fixtureDir: string): FixtureIngestResult;
}

function parseManifest(fixtureDir: string): FixtureManifest {
  const manifestPath = join(fixtureDir, 'capture.json');
  try {
    return JSON.parse(readFileSync(manifestPath, 'utf8')) as FixtureManifest;
  } catch (error) {
    throw new Error(
      `Could not read fixture manifest ${manifestPath}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

function buildSnapshot(fixtureDir: string, manifest: FixtureManifest): SourceArtefactSnapshot {
  const bytes = new Uint8Array(readFileSync(join(fixtureDir, manifest.rawFile)));
  const sha256 = sha256Hex(bytes);
  if (sha256 !== manifest.capture.sha256) {
    throw new Error(
      `Fixture artefact SHA-256 mismatch: manifest declares ${manifest.capture.sha256}, bytes hash to ${sha256}`,
    );
  }
  const source = createOfficialSource({
    id: manifest.source.id,
    name: manifest.source.name,
    issuingBody: manifest.source.issuingBody,
    publicationReference: manifest.source.publicationReference,
    publicationDate: manifest.source.publicationDate
      ? parseIsoDateOnly(manifest.source.publicationDate)
      : null,
    edition: manifest.source.edition ?? null,
    section: manifest.source.section ?? null,
    page: manifest.source.page ?? null,
  });
  const capture = createCaptureMetadata({
    retrievedAt: manifest.capture.retrievedAt,
    sourceUrl: manifest.capture.sourceUrl,
    mediaType: manifest.capture.mediaType,
    artefactSha256: sha256,
  });
  const declaredAliases = manifest.aliases?.map((alias) => {
    if (typeof alias !== 'string' || alias.trim().length === 0) {
      throw new Error('Fixture alias metadata must contain non-empty strings');
    }
    return alias;
  });
  return {
    bytes,
    sha256,
    mediaType: manifest.capture.mediaType,
    source,
    capture,
    ...(declaredAliases ? { declaredAliases } : {}),
  };
}

interface ExistingRecords {
  readonly legalInstrument: LegalInstrument;
  readonly legalInstrumentRecordId: string;
  readonly textVersion: TextVersion;
  readonly textVersionRecordId: string;
  readonly coverageDeclarationRecordId: string;
  readonly captureId: string;
}

type TemporalExpectation = Record<'enactment' | 'publication' | 'commencement', CalendarDate>;

function assertTemporalMatches(textVersion: TextVersion, expected: TemporalExpectation): void {
  for (const role of ['enactment', 'publication', 'commencement'] as const) {
    const assertion = textVersion.temporalAssertions.find(
      (candidate) => candidate.role === role && candidate.resolutionState === 'resolved',
    );
    if (assertion?.value.kind !== 'date') {
      throw new Error(`Extracted Text version has no resolved date-only ${role} assertion`);
    }
    const want = expected[role];
    const got = assertion.value;
    if (got.year !== want.year || got.month !== want.month || got.day !== want.day) {
      throw new Error(
        `Fixture temporal metadata for ${role} (${want.year}-${want.month}-${want.day}) disagrees with extracted value (${got.year}-${got.month}-${got.day})`,
      );
    }
  }
}

function findExistingRecords(
  store: AuthoritativeRecordStore,
  snapshot: SourceArtefactSnapshot,
  adapterId: string,
  adapterVersion: string,
  expectedTemporal: TemporalExpectation,
): ExistingRecords | null {
  const textVersionRecords = store.listByKind(RECORD_KINDS.textVersion);
  const legalInstrumentRecords = store.listByKind(RECORD_KINDS.legalInstrument);
  const coverageRecords = store.listByKind(RECORD_KINDS.coverageDeclaration);
  const captures = store.listCaptures();

  for (const record of textVersionRecords) {
    const textVersion = record.payload as TextVersion;
    const matchingCapture = textVersion.provenance.captures.some(
      (capture) => capture.artefactSha256 === snapshot.sha256,
    );
    const matchingAdapter =
      textVersion.provenance.adapter.adapterId === adapterId &&
      textVersion.provenance.adapter.adapterVersion === adapterVersion;
    if (!matchingCapture || !matchingAdapter) {
      continue;
    }
    const instrumentRecord = legalInstrumentRecords.find(
      (candidate) => (candidate.payload as LegalInstrument).id === textVersion.legalInstrumentId,
    );
    const coverageRecord = coverageRecords.find((candidate) =>
      (candidate.payload as CoverageDeclaration).legalInstrumentIds.includes(
        textVersion.legalInstrumentId,
      ),
    );
    const captureRecord = captures.find(
      (capture) =>
        capture.sha256 === snapshot.sha256 &&
        capture.adapter.adapterId === adapterId &&
        capture.adapter.adapterVersion === adapterVersion,
    );
    if (!instrumentRecord || !coverageRecord || !captureRecord) {
      continue;
    }
    if (
      canonicalJson(captureRecord.source) !== canonicalJson(snapshot.source) ||
      canonicalJson(captureRecord.capture) !== canonicalJson(snapshot.capture)
    ) {
      throw new Error('Artefact was already ingested with different source or capture metadata');
    }
    assertTemporalMatches(textVersion, expectedTemporal);
    return {
      legalInstrument: instrumentRecord.payload as LegalInstrument,
      legalInstrumentRecordId: instrumentRecord.id,
      textVersion,
      textVersionRecordId: record.id,
      coverageDeclarationRecordId: coverageRecord.id,
      captureId: captureRecord.id,
    };
  }
  return null;
}

export function createIntakeService(options: {
  readonly store: AuthoritativeRecordStore;
  readonly artefacts: ArtefactStore;
  readonly adapter: LegalSystemAdapter;
  readonly ids: IdMinter;
}): IntakeService {
  const { store, artefacts, adapter, ids } = options;

  return {
    ingestFixtureDirectory(fixtureDir: string): FixtureIngestResult {
      const manifest = parseManifest(fixtureDir);
      if (
        manifest.adapter.adapterId !== adapter.manifest.adapterId ||
        manifest.adapter.adapterVersion !== adapter.manifest.adapterVersion
      ) {
        throw new Error(
          `Fixture requires adapter ${manifest.adapter.adapterId}@${manifest.adapter.adapterVersion}, but provided adapter is ${adapter.manifest.adapterId}@${adapter.manifest.adapterVersion}`,
        );
      }

      const snapshot = buildSnapshot(fixtureDir, manifest);
      const expectedTemporal: TemporalExpectation = {
        enactment: parseIsoDateOnly(manifest.temporal.enactment),
        publication: parseIsoDateOnly(manifest.temporal.publication),
        commencement: parseIsoDateOnly(manifest.temporal.commencement),
      };
      if (
        manifest.coverage.legalTimeRange !== 'all-time' ||
        manifest.coverage.declaredGaps.length > 0
      ) {
        throw new Error(
          'This slice only supports an all-time coverage declaration with no declared gaps',
        );
      }

      const classification = adapter.classifySourceArtefact(snapshot);
      if (!classification.recognised || !classification.editorialStatus) {
        throw new Error(`Fixture was not recognised by adapter: ${classification.detail}`);
      }
      if (
        classification.editorialStatus.localStatus !==
          manifest.classification.editorialStatusLocal ||
        classification.editorialStatus.coreStatus !== manifest.classification.coreStatus
      ) {
        throw new Error(
          'Fixture classification metadata disagrees with the adapter classification',
        );
      }

      const existing = findExistingRecords(
        store,
        snapshot,
        adapter.manifest.adapterId,
        adapter.manifest.adapterVersion,
        expectedTemporal,
      );
      if (existing) {
        return {
          fixture: manifest.fixture,
          alreadyIngested: true,
          instrumentCitationLabel: existing.legalInstrument.citationLabel,
          legalInstrumentId: existing.legalInstrument.id,
          legalInstrumentRecordId: existing.legalInstrumentRecordId,
          textVersionId: existing.textVersion.id,
          textVersionRecordId: existing.textVersionRecordId,
          coverageDeclarationRecordId: existing.coverageDeclarationRecordId,
          captureId: existing.captureId,
          appendedRecordCounts: {
            legal_instrument: 0,
            text_version: 0,
            coverage_declaration: 0,
          },
        };
      }

      const extracted = adapter.extractTextVersion(snapshot, { ids });
      assertTemporalMatches(extracted.textVersion, expectedTemporal);

      const coverageDeclaration = createCoverageDeclaration({
        legalInstrumentIds: [extracted.legalInstrument.id],
        legalTimeRange: { kind: 'all-time' },
        declaredGaps: [],
        provenance: extracted.textVersion.provenance,
      });

      const legalInstrumentRecordId = ids.recordId();
      const textVersionRecordId = ids.recordId();
      const coverageDeclarationRecordId = ids.recordId();
      const captureId = ids.recordId();

      const captureDraft: CaptureDraft = {
        id: captureId,
        sha256: snapshot.sha256,
        source: snapshot.source,
        capture: snapshot.capture,
        adapter: createAdapterProvenance({
          adapterId: adapter.manifest.adapterId,
          adapterVersion: adapter.manifest.adapterVersion,
          ruleIds: extracted.ruleIds,
        }),
      };

      const artefactExisted = artefacts.has(snapshot.sha256);
      artefacts.put(snapshot.sha256, snapshot.bytes);
      try {
        store.appendCaptureAndRecords(captureDraft, [
          {
            id: legalInstrumentRecordId,
            kind: RECORD_KINDS.legalInstrument,
            schemaVersion: RECORD_SCHEMA_VERSION,
            payload: extracted.legalInstrument,
          },
          {
            id: textVersionRecordId,
            kind: RECORD_KINDS.textVersion,
            schemaVersion: RECORD_SCHEMA_VERSION,
            payload: extracted.textVersion,
          },
          {
            id: coverageDeclarationRecordId,
            kind: RECORD_KINDS.coverageDeclaration,
            schemaVersion: RECORD_SCHEMA_VERSION,
            payload: coverageDeclaration,
          },
        ]);
      } catch (error) {
        if (!artefactExisted) {
          try {
            unlinkSync(artefacts.pathFor(snapshot.sha256));
          } catch {
            // Preserve the original append failure if the unrecorded file is already gone.
          }
        }
        throw error;
      }

      return {
        fixture: manifest.fixture,
        alreadyIngested: false,
        instrumentCitationLabel: extracted.legalInstrument.citationLabel,
        legalInstrumentId: extracted.legalInstrument.id,
        legalInstrumentRecordId,
        textVersionId: extracted.textVersion.id,
        textVersionRecordId,
        coverageDeclarationRecordId,
        captureId,
        appendedRecordCounts: {
          legal_instrument: 1,
          text_version: 1,
          coverage_declaration: 1,
        },
      };
    },
  };
}
