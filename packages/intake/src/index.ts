import { readFileSync, unlinkSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  canonicalJson,
  createAdapterProvenance,
  createCaptureMetadata,
  createCoverageDeclaration,
  createLegalInstrumentId,
  createOfficialSource,
  createProvenance,
  createValidationFinding,
  RECORD_KINDS,
  RECORD_SCHEMA_VERSION,
  validateCoreCandidate,
  type AdapterProvenance,
  type CalendarDate,
  type CoverageDeclaration,
  type EditorialStatus,
  type IdMinter,
  type Provenance,
  type RecordId,
  type TextVersion,
  type ValidationFinding,
} from '@difflaw/core';
import {
  parseIsoDateOnly,
  type AdapterFinding,
  type CorrectionClassification,
  type CorrectionClassificationContext,
  type ExtractionOptions,
  type ExtractionResult,
  type LegalSystemAdapter,
  type SourceArtefactSnapshot,
  type SourceClassification,
  type SourceClassificationContext,
  type SourceRole,
} from '@difflaw/adapter-contract';
import {
  sha256Hex,
  type ArtefactCaptureRecord,
  type ArtefactStore,
  type AuthoritativeRecordStore,
  type CaptureDraft,
} from '@difflaw/store';

interface CaptureManifestSource {
  readonly id: string;
  readonly name: string;
  readonly issuingBody: string;
  readonly publicationReference: string;
  readonly publicationDate?: string | null | undefined;
  readonly edition?: string | null | undefined;
  readonly section?: string | null | undefined;
  readonly page?: string | null | undefined;
}

interface CaptureManifestCapture {
  readonly origin: string;
  readonly retrievedAt: string;
  readonly mediaType: string;
  readonly extractionTooling: { readonly name: string; readonly version: string };
  readonly sha256?: string | undefined;
  readonly authenticityNotes?: ReadonlyArray<string> | undefined;
  readonly ocrNotes?: ReadonlyArray<string> | undefined;
  readonly accessWarnings?: ReadonlyArray<string> | undefined;
}

interface CaptureManifestCorrection {
  readonly kind: string;
  readonly correctsCaptureId: string;
  readonly sourceBasis?: string | null | undefined;
}

export interface CaptureManifest {
  readonly rawFile: string;
  readonly source: CaptureManifestSource;
  readonly capture: CaptureManifestCapture;
  readonly declaredAliases?: ReadonlyArray<string> | undefined;
  readonly correction?: CaptureManifestCorrection | undefined;
}

export interface SourceClassificationRecordPayload {
  readonly captureId: string;
  readonly adapter: AdapterProvenance;
  readonly recognised: boolean;
  readonly sourceRole: SourceRole;
  readonly artefactKind: string;
  readonly editorialStatus: EditorialStatus | null;
  readonly supportsExtraction: boolean;
  readonly correction: CorrectionClassification | null;
  readonly detail: string;
  readonly provenance: Provenance;
}

export interface ProposedRecordDraft {
  readonly kind: string;
  readonly schemaVersion: number;
  readonly payload: unknown;
}

export interface CandidateCorrectionSummary {
  readonly correctionKind: string;
  readonly policyRuleId: string;
  readonly classification: CorrectionClassification['classification'];
  readonly originalCaptureId: string;
  readonly originalTextVersionId: string;
  readonly originalLegalInstrumentId: string;
  readonly correctedTextVersionId: string;
}

export interface IntakeCandidatePayload {
  readonly captureId: string;
  readonly classificationRecordId: string;
  readonly adapter: AdapterProvenance;
  readonly proposedRecords: ReadonlyArray<ProposedRecordDraft>;
  readonly correction: CandidateCorrectionSummary | null;
}

export interface OfficialCorrectionPayload {
  readonly captureId: string;
  readonly originalCaptureId: string;
  readonly policyRuleId: string;
  readonly correctionKind: string;
  readonly classification: CorrectionClassification['classification'];
  readonly emitsCorrectedTextVersion: boolean;
  readonly originalTextVersionId: string | null;
  readonly correctedTextVersionId: string | null;
  readonly provenance: Provenance;
}

export interface CaptureResult {
  readonly captureId: RecordId;
  readonly sha256: string;
  readonly contentHash: string;
  readonly alreadyCaptured: boolean;
}

export interface FindingCounts {
  readonly error: number;
  readonly warning: number;
  readonly info: number;
}

export interface ValidateResult {
  readonly captureId: RecordId;
  readonly alreadyValidated: boolean;
  readonly classification: SourceClassificationRecordPayload;
  readonly candidateRecordId: RecordId | null;
  readonly correctionRecordId: RecordId | null;
  readonly findings: ReadonlyArray<ValidationFinding>;
  readonly findingCounts: FindingCounts;
  readonly proposedRecordCount: number;
}

export interface AppendResult {
  readonly captureId: RecordId;
  readonly alreadyAppended: boolean;
  readonly candidateRecordId: RecordId;
  readonly recordIds: ReadonlyArray<RecordId>;
  readonly appendedRecordCounts: Readonly<Record<string, number>>;
}

export interface IntakeService {
  capture(manifestPath: string): CaptureResult;
  validate(captureId: string): ValidateResult;
  findings(captureId: string): ReadonlyArray<ValidationFinding>;
  append(captureId: string): AppendResult;
}

function parseManifest(manifestPath: string): CaptureManifest {
  try {
    return JSON.parse(readFileSync(manifestPath, 'utf8')) as CaptureManifest;
  } catch (error) {
    throw new Error(
      `Could not read capture manifest ${manifestPath}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

function buildCaptureDraft(
  manifestPath: string,
  manifest: CaptureManifest,
  id: RecordId,
): { readonly draft: CaptureDraft; readonly bytes: Uint8Array; readonly sha256: string } {
  const rawPath = resolve(dirname(manifestPath), manifest.rawFile);
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(readFileSync(rawPath));
  } catch (error) {
    throw new Error(
      `Could not read raw artefact ${rawPath}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const sha256 = sha256Hex(bytes);
  if (manifest.capture.sha256 && manifest.capture.sha256 !== sha256) {
    throw new Error(
      `Capture manifest SHA-256 mismatch: declared ${manifest.capture.sha256}, bytes hash to ${sha256}`,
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
    origin: manifest.capture.origin,
    mediaType: manifest.capture.mediaType,
    artefactSha256: sha256,
    extractionTooling: manifest.capture.extractionTooling,
    authenticityNotes: manifest.capture.authenticityNotes ?? [],
    ocrNotes: manifest.capture.ocrNotes ?? [],
    accessWarnings: manifest.capture.accessWarnings ?? [],
    declaredAliases: manifest.declaredAliases ?? [],
    correction: manifest.correction
      ? {
          kind: manifest.correction.kind,
          correctsCaptureId: manifest.correction.correctsCaptureId,
          sourceBasis: manifest.correction.sourceBasis ?? null,
        }
      : null,
  });
  return {
    draft: { id, sha256, source, capture },
    bytes,
    sha256,
  };
}

function provenanceFor(
  capture: ArtefactCaptureRecord,
  adapter: LegalSystemAdapter,
  ruleIds: ReadonlyArray<string>,
): Provenance {
  return createProvenance({
    officialSources: [capture.source],
    captures: [capture.capture],
    adapter: createAdapterProvenance({
      adapterId: adapter.manifest.adapterId,
      adapterVersion: adapter.manifest.adapterVersion,
      ruleIds: [...ruleIds],
    }),
  });
}

function adapterFindingToValidationFinding(input: {
  readonly finding: AdapterFinding;
  readonly captureId: string;
  readonly candidateId: string | null;
  readonly provenance: Provenance;
}): ValidationFinding {
  return createValidationFinding({
    captureId: input.captureId,
    candidateId: input.candidateId,
    layer: input.finding.layer,
    ruleId: input.finding.ruleId,
    severity: input.finding.severity,
    message: input.finding.message,
    subject: input.finding.subject,
    resolvingEvidence: input.finding.resolvingEvidence,
    provenance: input.provenance,
  });
}

function findOriginalTextVersion(
  store: AuthoritativeRecordStore,
  originalCapture: ArtefactCaptureRecord | null,
): TextVersion | null {
  if (!originalCapture) {
    return null;
  }
  const textVersions = store.listByKind(RECORD_KINDS.textVersion);
  let match: TextVersion | null = null;
  for (const record of textVersions) {
    const textVersion = record.payload as TextVersion;
    if (
      textVersion.provenance?.captures?.some(
        (capture) => capture.artefactSha256 === originalCapture.sha256,
      )
    ) {
      match = textVersion;
    }
  }
  return match;
}

function dateFromAssertion(
  assertion: TextVersion['temporalAssertions'][number] | undefined,
): CalendarDate | null {
  if (assertion?.resolutionState !== 'resolved') {
    return null;
  }
  if (assertion.value.kind !== 'date') {
    return null;
  }
  return assertion.value;
}

function buildClassificationContext(
  store: AuthoritativeRecordStore,
  capture: ArtefactCaptureRecord,
): SourceClassificationContext {
  const correction = capture.capture.correction;
  if (!correction) {
    return {};
  }
  const originalCapture = store.readCaptureById(correction.correctsCaptureId);
  const originalTextVersion = findOriginalTextVersion(store, originalCapture);
  const publicationAssertion = originalTextVersion?.temporalAssertions.find(
    (assertion) => assertion.role === 'publication',
  );
  const commencementAssertion = originalTextVersion?.temporalAssertions.find(
    (assertion) => assertion.role === 'commencement',
  );
  const originalLegalInstrumentId = originalTextVersion?.legalInstrumentId ?? null;
  const correctionContext: CorrectionClassificationContext = {
    kind: correction.kind,
    correctsCaptureId: correction.correctsCaptureId,
    sourceBasis: correction.sourceBasis,
    originalCaptureFound: originalCapture !== null,
    originalPublicationDate: dateFromAssertion(publicationAssertion),
    originalCommencementDate: dateFromAssertion(commencementAssertion),
    originalCommencementResolution: commencementAssertion?.resolutionState ?? null,
    originalTextVersionId: originalTextVersion?.id ?? null,
    originalLegalInstrumentId,
  };
  return { correction: correctionContext };
}

function classificationRecordPayload(
  capture: ArtefactCaptureRecord,
  adapter: LegalSystemAdapter,
  classification: SourceClassification,
): SourceClassificationRecordPayload {
  const adapterProvenance = createAdapterProvenance({
    adapterId: adapter.manifest.adapterId,
    adapterVersion: adapter.manifest.adapterVersion,
    ruleIds: [...classification.ruleIds],
  });
  return {
    captureId: capture.id,
    adapter: adapterProvenance,
    recognised: classification.recognised,
    sourceRole: classification.sourceRole,
    artefactKind: classification.artefactKind,
    editorialStatus: classification.editorialStatus,
    supportsExtraction: classification.supportsExtraction,
    correction: classification.correction,
    detail: classification.detail,
    provenance: createProvenance({
      officialSources: [capture.source],
      captures: [capture.capture],
      adapter: adapterProvenance,
    }),
  };
}

function recordsFor<T extends { readonly captureId: string }>(
  store: AuthoritativeRecordStore,
  kind: string,
  captureId: string,
): Array<{ readonly id: RecordId; readonly payload: T }> {
  return store
    .listByKind(kind)
    .map((record) => ({ id: record.id, payload: record.payload as T }))
    .filter((record) => record.payload.captureId === captureId);
}

export function createIntakeService(options: {
  readonly store: AuthoritativeRecordStore;
  readonly artefacts: ArtefactStore;
  readonly adapter: LegalSystemAdapter;
  readonly ids: IdMinter;
}): IntakeService {
  const { store, artefacts, adapter, ids } = options;

  function buildValidateResult(
    captureId: RecordId,
    alreadyValidated: boolean,
    classificationPayload: SourceClassificationRecordPayload,
    candidateRecordId: RecordId | null,
    correctionRecordId: RecordId | null,
    findings: ReadonlyArray<ValidationFinding>,
    proposedRecordCount: number,
  ): ValidateResult {
    return {
      captureId,
      alreadyValidated,
      classification: classificationPayload,
      candidateRecordId,
      correctionRecordId,
      findings,
      findingCounts: {
        error: findings.filter((finding) => finding.severity === 'error').length,
        warning: findings.filter((finding) => finding.severity === 'warning').length,
        info: findings.filter((finding) => finding.severity === 'info').length,
      },
      proposedRecordCount,
    };
  }

  return {
    capture(manifestPath: string): CaptureResult {
      const manifest = parseManifest(manifestPath);
      const captureId = ids.recordId();
      const { draft, bytes, sha256 } = buildCaptureDraft(manifestPath, manifest, captureId);
      const existing = store
        .listCaptures()
        .find(
          (capture) =>
            capture.sha256 === sha256 &&
            canonicalJson(capture.source) === canonicalJson(draft.source) &&
            canonicalJson(capture.capture) === canonicalJson(draft.capture),
        );
      if (existing) {
        if (!artefacts.has(sha256)) {
          artefacts.put(sha256, bytes);
        }
        return {
          captureId: existing.id,
          sha256,
          contentHash: existing.contentHash,
          alreadyCaptured: true,
        };
      }

      const existed = artefacts.has(sha256);
      artefacts.put(sha256, bytes);
      try {
        const record = store.appendCapture(draft);
        return {
          captureId: record.id,
          sha256,
          contentHash: record.contentHash,
          alreadyCaptured: false,
        };
      } catch (error) {
        if (!existed) {
          try {
            unlinkSync(artefacts.pathFor(sha256));
          } catch {
            // Preserve the original append error if the unrecorded file is already gone.
          }
        }
        throw error;
      }
    },

    validate(captureId: string): ValidateResult {
      const capture = store.readCaptureById(captureId);
      if (!capture) {
        throw new Error(`Unknown capture: ${captureId}`);
      }
      const existingClassifications = recordsFor<SourceClassificationRecordPayload>(
        store,
        RECORD_KINDS.sourceClassification,
        capture.id,
      );
      if (existingClassifications.length > 0) {
        const existing = existingClassifications[0] as {
          id: RecordId;
          payload: SourceClassificationRecordPayload;
        };
        if (
          existing.payload.adapter.adapterId !== adapter.manifest.adapterId ||
          existing.payload.adapter.adapterVersion !== adapter.manifest.adapterVersion
        ) {
          throw new Error(
            `Capture ${capture.id} was already validated with adapter ${existing.payload.adapter.adapterId}@${existing.payload.adapter.adapterVersion}; capture the artefact again to validate with ${adapter.manifest.adapterId}@${adapter.manifest.adapterVersion}`,
          );
        }
        const candidate =
          recordsFor<IntakeCandidatePayload>(store, RECORD_KINDS.intakeCandidate, capture.id)[0] ??
          null;
        const correction =
          recordsFor<OfficialCorrectionPayload>(
            store,
            RECORD_KINDS.officialCorrection,
            capture.id,
          )[0] ?? null;
        const findings = recordsFor<ValidationFinding>(
          store,
          RECORD_KINDS.validationFinding,
          capture.id,
        ).map((record) => record.payload);
        return buildValidateResult(
          capture.id,
          true,
          existing.payload,
          candidate?.id ?? null,
          correction?.id ?? null,
          findings,
          candidate?.payload.proposedRecords.length ?? 0,
        );
      }

      const bytes = artefacts.read(capture.sha256);
      const snapshot: SourceArtefactSnapshot = {
        bytes,
        sha256: capture.sha256,
        mediaType: capture.capture.mediaType,
        source: capture.source,
        capture: capture.capture,
      };
      const context = buildClassificationContext(store, capture);
      const classification = adapter.classifySourceArtefact(snapshot, context);
      const classificationPayload = classificationRecordPayload(capture, adapter, classification);
      const classificationRecordId = ids.recordId();

      let extraction: ExtractionResult = { candidate: null, findings: [], ruleIds: [] };
      if (classification.recognised && classification.supportsExtraction) {
        const correction =
          context.correction &&
          classification.correction?.emitsCorrectedTextVersion &&
          context.correction.originalLegalInstrumentId
            ? {
                kind: context.correction.kind,
                originalLegalInstrumentId: createLegalInstrumentId(
                  context.correction.originalLegalInstrumentId,
                ),
              }
            : null;
        const extractionOptions: ExtractionOptions = {
          ids,
          ...(correction ? { correction } : {}),
        };
        extraction = adapter.extractTextVersion(snapshot, extractionOptions);
      }

      const candidateRecordId = extraction.candidate ? ids.recordId() : null;
      const allFindings: ValidationFinding[] = [];

      for (const finding of extraction.findings) {
        allFindings.push(
          adapterFindingToValidationFinding({
            finding,
            captureId: capture.id,
            candidateId: candidateRecordId,
            provenance: provenanceFor(capture, adapter, [finding.ruleId]),
          }),
        );
      }

      if (extraction.candidate) {
        const coreFindings = validateCoreCandidate({
          captureId: capture.id,
          candidateId: candidateRecordId,
          provenance: extraction.candidate.textVersion.provenance,
          legalInstrument: extraction.candidate.legalInstrument,
          textVersion: extraction.candidate.textVersion,
        });
        allFindings.push(...coreFindings);
      }

      const adapterValidationFindings = adapter.validateCandidate({
        captureId: capture.id,
        snapshot,
        classification,
        classificationContext: context,
        candidate: extraction.candidate,
        extractionFindings: extraction.findings,
      });
      for (const finding of adapterValidationFindings) {
        allFindings.push(
          adapterFindingToValidationFinding({
            finding,
            captureId: capture.id,
            candidateId: candidateRecordId,
            provenance: provenanceFor(capture, adapter, [
              finding.ruleId,
              ...classification.ruleIds,
              ...extraction.ruleIds,
            ]),
          }),
        );
      }

      const proposedRecords: ProposedRecordDraft[] = [];
      if (extraction.candidate) {
        if (extraction.candidate.legalInstrument) {
          proposedRecords.push({
            kind: RECORD_KINDS.legalInstrument,
            schemaVersion: RECORD_SCHEMA_VERSION,
            payload: extraction.candidate.legalInstrument,
          });
        }
        proposedRecords.push({
          kind: RECORD_KINDS.textVersion,
          schemaVersion: RECORD_SCHEMA_VERSION,
          payload: extraction.candidate.textVersion,
        });
        if (extraction.candidate.legalInstrument) {
          const coverage: CoverageDeclaration = createCoverageDeclaration({
            legalInstrumentIds: [extraction.candidate.textVersion.legalInstrumentId],
            legalTimeRange: { kind: 'all-time' },
            declaredGaps: [],
            provenance: extraction.candidate.textVersion.provenance,
          });
          proposedRecords.push({
            kind: RECORD_KINDS.coverageDeclaration,
            schemaVersion: RECORD_SCHEMA_VERSION,
            payload: coverage,
          });
        }
      }

      const correctionContext = context.correction;
      const correctionClassification = classification.correction;
      const candidateCorrection: CandidateCorrectionSummary | null =
        extraction.candidate &&
        correctionContext &&
        correctionClassification &&
        correctionContext.originalTextVersionId &&
        correctionContext.originalLegalInstrumentId
          ? {
              correctionKind: correctionClassification.kind,
              policyRuleId: correctionClassification.policyRuleId,
              classification: correctionClassification.classification,
              originalCaptureId: correctionContext.correctsCaptureId,
              originalTextVersionId: correctionContext.originalTextVersionId,
              originalLegalInstrumentId: correctionContext.originalLegalInstrumentId,
              correctedTextVersionId: extraction.candidate.textVersion.id,
            }
          : null;

      const candidatePayload: IntakeCandidatePayload | null = extraction.candidate
        ? {
            captureId: capture.id,
            classificationRecordId,
            adapter: createAdapterProvenance({
              adapterId: adapter.manifest.adapterId,
              adapterVersion: adapter.manifest.adapterVersion,
              ruleIds: [...new Set([...classification.ruleIds, ...extraction.ruleIds])],
            }),
            proposedRecords,
            correction: candidateCorrection,
          }
        : null;

      const correctionRecordPayload: OfficialCorrectionPayload | null =
        correctionClassification && capture.capture.correction
          ? {
              captureId: capture.id,
              originalCaptureId: capture.capture.correction.correctsCaptureId,
              policyRuleId: correctionClassification.policyRuleId,
              correctionKind: correctionClassification.kind,
              classification: correctionClassification.classification,
              emitsCorrectedTextVersion: correctionClassification.emitsCorrectedTextVersion,
              originalTextVersionId: correctionContext?.originalTextVersionId ?? null,
              correctedTextVersionId: extraction.candidate?.textVersion.id ?? null,
              provenance: provenanceFor(capture, adapter, [
                correctionClassification.policyRuleId,
                ...classification.ruleIds,
              ]),
            }
          : null;

      const correctionRecordId = correctionRecordPayload ? ids.recordId() : null;
      const drafts = [
        {
          id: classificationRecordId,
          kind: RECORD_KINDS.sourceClassification,
          schemaVersion: RECORD_SCHEMA_VERSION,
          payload: classificationPayload,
        },
        ...(candidateRecordId && candidatePayload
          ? [
              {
                id: candidateRecordId,
                kind: RECORD_KINDS.intakeCandidate,
                schemaVersion: RECORD_SCHEMA_VERSION,
                payload: candidatePayload,
              },
            ]
          : []),
        ...(correctionRecordId && correctionRecordPayload
          ? [
              {
                id: correctionRecordId,
                kind: RECORD_KINDS.officialCorrection,
                schemaVersion: RECORD_SCHEMA_VERSION,
                payload: correctionRecordPayload,
              },
            ]
          : []),
        ...allFindings.map((finding) => ({
          id: ids.recordId(),
          kind: RECORD_KINDS.validationFinding,
          schemaVersion: RECORD_SCHEMA_VERSION,
          payload: finding,
        })),
      ];
      store.appendMany(drafts);

      return buildValidateResult(
        capture.id,
        false,
        classificationPayload,
        candidateRecordId,
        correctionRecordId,
        allFindings,
        proposedRecords.length,
      );
    },

    findings(captureId: string): ReadonlyArray<ValidationFinding> {
      const capture = store.readCaptureById(captureId);
      if (!capture) {
        throw new Error(`Unknown capture: ${captureId}`);
      }
      return recordsFor<ValidationFinding>(store, RECORD_KINDS.validationFinding, capture.id).map(
        (record) => record.payload,
      );
    },

    append(captureId: string): AppendResult {
      const capture = store.readCaptureById(captureId);
      if (!capture) {
        throw new Error(`Unknown capture: ${captureId}`);
      }
      const classification = recordsFor<SourceClassificationRecordPayload>(
        store,
        RECORD_KINDS.sourceClassification,
        capture.id,
      )[0];
      if (!classification) {
        throw new Error(`Capture ${capture.id} has not been validated`);
      }
      const candidate = recordsFor<IntakeCandidatePayload>(
        store,
        RECORD_KINDS.intakeCandidate,
        capture.id,
      )[0];
      if (!candidate) {
        throw new Error(`Capture ${capture.id} has no appendable candidate record set`);
      }
      const findings = recordsFor<ValidationFinding>(
        store,
        RECORD_KINDS.validationFinding,
        capture.id,
      ).map((record) => record.payload);
      const errors = findings.filter((finding) => finding.severity === 'error');
      if (errors.length > 0) {
        throw new Error(
          `Capture ${capture.id} has ${errors.length} blocking error finding(s); resolve them before appending`,
        );
      }

      const proposedTextVersion = candidate.payload.proposedRecords.find(
        (record) => record.kind === RECORD_KINDS.textVersion,
      );
      if (!proposedTextVersion) {
        throw new Error(`Capture ${capture.id} candidate has no Text version payload`);
      }
      const proposedTextVersionId = (proposedTextVersion.payload as TextVersion).id;
      const existingTextVersions = store.listByKind(RECORD_KINDS.textVersion);
      const existingForCandidate = existingTextVersions.find(
        (record) => (record.payload as TextVersion).id === proposedTextVersionId,
      );
      if (existingForCandidate) {
        return {
          captureId: capture.id,
          alreadyAppended: true,
          candidateRecordId: candidate.id,
          recordIds: [existingForCandidate.id],
          appendedRecordCounts: {},
        };
      }

      const conflictingExisting = existingTextVersions.find((record) => {
        const textVersion = record.payload as TextVersion;
        return (
          textVersion.provenance?.captures?.some(
            (existingCapture) => existingCapture.artefactSha256 === capture.sha256,
          ) &&
          textVersion.provenance?.adapter?.adapterId === classification.payload.adapter.adapterId &&
          textVersion.provenance?.adapter?.adapterVersion ===
            classification.payload.adapter.adapterVersion
        );
      });
      if (conflictingExisting) {
        throw new Error(
          `Artefact ${capture.sha256} was already appended with different capture metadata or adapter provenance`,
        );
      }

      const drafts = candidate.payload.proposedRecords.map((record) => ({
        id: ids.recordId(),
        kind: record.kind,
        schemaVersion: record.schemaVersion,
        payload: record.payload,
      }));
      const appended = store.appendMany(drafts);
      const counts: Record<string, number> = {};
      for (const record of appended) {
        counts[record.kind] = (counts[record.kind] ?? 0) + 1;
      }
      return {
        captureId: capture.id,
        alreadyAppended: false,
        candidateRecordId: candidate.id,
        recordIds: appended.map((record) => record.id),
        appendedRecordCounts: counts,
      };
    },
  };
}
