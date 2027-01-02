import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createLegalInstrumentId,
  createProvisionId,
  createRecordId,
  createTextVersionId,
  RECORD_KINDS,
  type TextVersion,
} from '@difflaw/core';
import { createBrazilAdapter } from '../../adapters/brazil/src/index.js';
import {
  createFileArtefactStore,
  openLocalStore,
  sha256Hex,
  type AuthoritativeRecordStore,
} from '@difflaw/store';
import {
  createIntakeService,
  type IntakeCandidatePayload,
  type OfficialCorrectionPayload,
  type SourceClassificationRecordPayload,
} from '../src/index.js';

const FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../tests/fixtures/br-synthetic-constitution',
);
const PARTIAL_FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../tests/fixtures/br-dou-partial',
);
const COMPILED_FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../tests/fixtures/br-compiled',
);
const RETIFICACAO_FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../tests/fixtures/br-dou-retificacao',
);
const REPUBLICACAO_FIXTURE_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../tests/fixtures/br-dou-republicacao',
);

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'difflaw-intake-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function deterministicIds() {
  let counter = 0;
  const next = () => {
    counter += 1;
    return `00000000-0000-7000-8000-${String(counter).padStart(12, '0')}`;
  };
  return {
    legalInstrumentId: () => createLegalInstrumentId(next()),
    provisionId: () => createProvisionId(next()),
    textVersionId: () => createTextVersionId(next()),
    recordId: () => createRecordId(next()),
  };
}

function setup() {
  const dataDir = join(makeTempDir(), 'data');
  const store = openLocalStore(dataDir);
  const artefacts = createFileArtefactStore(join(dataDir, 'artefacts'));
  const intake = createIntakeService({
    store,
    artefacts,
    adapter: createBrazilAdapter(),
    ids: deterministicIds(),
  });
  return { dataDir, store, artefacts, intake };
}

function copyFixture(
  fixtureDir: string,
  replacements: Readonly<Record<string, string>> = {},
): string {
  const target = join(makeTempDir(), 'fixture');
  cpSync(fixtureDir, target, { recursive: true });
  for (const [placeholder, value] of Object.entries(replacements)) {
    const manifestPath = join(target, 'capture.json');
    const text = readFileSync(manifestPath, 'utf8').replaceAll(placeholder, value);
    writeFileSync(manifestPath, text);
  }
  return join(target, 'capture.json');
}

function inlineFixture(input: {
  readonly html: string;
  readonly mediaType?: string;
  readonly correction?: { kind: string; correctsCaptureId: string; sourceBasis?: string };
}): string {
  const dir = join(makeTempDir(), 'inline-fixture');
  cpSync(FIXTURE_DIR, dir, { recursive: true });
  const bytes = new TextEncoder().encode(input.html);
  writeFileSync(join(dir, 'source.html'), bytes);
  const manifest = JSON.parse(readFileSync(resolve(FIXTURE_DIR, 'capture.json'), 'utf8')) as {
    capture: Record<string, unknown>;
    source: Record<string, unknown>;
    rawFile: string;
    correction?: unknown;
  };
  manifest.capture.mediaType = input.mediaType ?? 'text/html';
  manifest.capture.sha256 = sha256Hex(bytes);
  delete manifest.correction;
  if (input.correction) {
    manifest.correction = input.correction;
    delete manifest.capture.sha256;
  }
  manifest.source.publicationDate = undefined;
  writeFileSync(join(dir, 'capture.json'), JSON.stringify(manifest));
  return join(dir, 'capture.json');
}

function classificationRecord(
  store: AuthoritativeRecordStore,
  captureId: string,
): SourceClassificationRecordPayload {
  const record = store
    .listByKind(RECORD_KINDS.sourceClassification)
    .find((entry) => (entry.payload as SourceClassificationRecordPayload).captureId === captureId);
  if (!record) {
    throw new Error(`No classification record for ${captureId}`);
  }
  return record.payload as SourceClassificationRecordPayload;
}

describe('staged local official-source intake', () => {
  it('captures, validates, inspects, and appends the synthetic DOU fixture idempotently', () => {
    const { store, artefacts, intake } = setup();
    try {
      const captured = intake.capture(resolve(FIXTURE_DIR, 'capture.json'));
      expect(captured.alreadyCaptured).toBe(false);
      expect(captured.sha256).toBe(
        '85e96cc58c74cf2b5f58d5e60f5598dc8cc28dd0f0805ab20de8352e3c8859a3',
      );
      expect(captured.contentHash).toMatch(/^[0-9a-f]{64}$/);

      const rawBytes = new Uint8Array(readFileSync(resolve(FIXTURE_DIR, 'source.html')));
      expect(artefacts.read(captured.sha256)).toEqual(rawBytes);
      const captureRecord = store.readCaptureById(captured.captureId);
      expect(captureRecord).not.toBeNull();
      expect(captureRecord?.capture.origin).toBe(
        'https://synthetic.example.invalid/dou/2026-01-15/001/pagina-1',
      );
      expect(captureRecord?.capture.extractionTooling).toEqual({
        name: 'difflaw-html-extractor',
        version: '0.1.0',
      });
      expect(captureRecord?.capture.authenticityNotes).toHaveLength(1);
      expect(captureRecord?.capture.ocrNotes).toEqual(['Born-digital HTML; no OCR performed.']);
      expect(captureRecord?.capture.accessWarnings).toEqual([
        'Synthetic fixture only; not a real official publication.',
      ]);
      expect(captureRecord?.capture.declaredAliases).toEqual(['CS/2026']);

      const validated = intake.validate(captured.captureId);
      expect(validated.alreadyValidated).toBe(false);
      expect(validated.findingCounts).toEqual({ error: 0, warning: 0, info: 0 });
      expect(validated.findings).toEqual([]);
      expect(validated.candidateRecordId).not.toBeNull();
      expect(validated.proposedRecordCount).toBe(3);
      const classification = classificationRecord(store, captured.captureId);
      expect(classification.adapter.adapterId).toBe('br');
      expect(classification.adapter.adapterVersion).toBe('0.1.0');
      expect(classification.sourceRole).toBe('official_publication');
      expect(classification.artefactKind).toBe('dou_act_page');
      expect(classification.editorialStatus?.coreStatus).toBe('enacted_text');

      expect(intake.findings(captured.captureId)).toEqual([]);
      const appended = intake.append(captured.captureId);
      expect(appended.alreadyAppended).toBe(false);
      expect(appended.appendedRecordCounts).toEqual({
        legal_instrument: 1,
        text_version: 1,
        coverage_declaration: 1,
      });
      expect(store.listByKind(RECORD_KINDS.legalInstrument)).toHaveLength(1);
      expect(store.listByKind(RECORD_KINDS.textVersion)).toHaveLength(1);
      expect(store.listByKind(RECORD_KINDS.coverageDeclaration)).toHaveLength(1);
      expect(store.listByKind(RECORD_KINDS.intakeCandidate)).toHaveLength(1);

      const repeatCapture = intake.capture(resolve(FIXTURE_DIR, 'capture.json'));
      expect(repeatCapture.alreadyCaptured).toBe(true);
      expect(repeatCapture.captureId).toBe(captured.captureId);
      const repeatValidate = intake.validate(captured.captureId);
      expect(repeatValidate.alreadyValidated).toBe(true);
      expect(store.listByKind(RECORD_KINDS.sourceClassification)).toHaveLength(1);
      expect(store.listByKind(RECORD_KINDS.intakeCandidate)).toHaveLength(1);
      const repeatAppend = intake.append(captured.captureId);
      expect(repeatAppend.alreadyAppended).toBe(true);
      expect(repeatAppend.appendedRecordCounts).toEqual({});
      expect(store.listByKind(RECORD_KINDS.textVersion)).toHaveLength(1);
      expect(store.listCaptures()).toHaveLength(1);
    } finally {
      store.close();
    }
  });

  it('captures an updated source file as a new artefact and capture without altering the earlier capture', () => {
    const { store, artefacts, intake } = setup();
    try {
      const first = intake.capture(resolve(FIXTURE_DIR, 'capture.json'));
      const manifestPath = copyFixture(FIXTURE_DIR);
      const dir = dirname(manifestPath);
      const sourcePath = join(dir, 'source.html');
      writeFileSync(sourcePath, `${readFileSync(sourcePath, 'utf8')}\n<!-- updated capture -->\n`);
      const updatedManifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
        capture: { sha256?: string };
      };
      delete updatedManifest.capture.sha256;
      writeFileSync(manifestPath, JSON.stringify(updatedManifest));
      const second = intake.capture(manifestPath);
      expect(second.alreadyCaptured).toBe(false);
      expect(second.captureId).not.toBe(first.captureId);
      expect(second.sha256).not.toBe(first.sha256);
      expect(store.listCaptures()).toHaveLength(2);
      expect(artefacts.read(first.sha256)).toEqual(
        new Uint8Array(readFileSync(resolve(FIXTURE_DIR, 'source.html'))),
      );
      expect(artefacts.has(second.sha256)).toBe(true);
    } finally {
      store.close();
    }
  });

  it('persists rejection findings for unrecognised artefacts and refuses append', () => {
    const { store, intake } = setup();
    try {
      const manifestPath = inlineFixture({
        html: '<!DOCTYPE html><html lang="pt-BR"><body>not an act</body></html>',
      });
      const captured = intake.capture(manifestPath);
      const validated = intake.validate(captured.captureId);
      expect(validated.candidateRecordId).toBeNull();
      expect(validated.findingCounts.error).toBeGreaterThan(0);
      expect(validated.findings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            layer: 'adapter',
            ruleId: 'V-BR-R01',
            severity: 'error',
          }),
        ]),
      );
      expect(intake.findings(captured.captureId)).toEqual(validated.findings);
      expect(store.listByKind(RECORD_KINDS.validationFinding)).toHaveLength(
        validated.findings.length,
      );
      expect(() => intake.append(captured.captureId)).toThrow(/no appendable candidate/);
      expect(store.listByKind(RECORD_KINDS.textVersion)).toEqual([]);
    } finally {
      store.close();
    }
  });

  it('captures and caveats compiled artefacts without emitting a Text version or Legal change', () => {
    const { store, intake } = setup();
    try {
      const captured = intake.capture(resolve(COMPILED_FIXTURE_DIR, 'capture.json'));
      const validated = intake.validate(captured.captureId);
      expect(validated.candidateRecordId).toBeNull();
      expect(validated.classification.editorialStatus?.coreStatus).toBe('official_compiled_text');
      expect(validated.classification.sourceRole).toBe('official_compilation');
      expect(validated.classification.artefactKind).toBe('compiled_portal_html');
      expect(validated.findings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            layer: 'source_conformance',
            ruleId: 'V-BR-R11',
            severity: 'warning',
          }),
        ]),
      );
      expect(() => intake.append(captured.captureId)).toThrow(/no appendable candidate/);
      expect(store.listByKind(RECORD_KINDS.legalInstrument)).toEqual([]);
      expect(store.listByKind(RECORD_KINDS.textVersion)).toEqual([]);
    } finally {
      store.close();
    }
  });

  it('keeps partial candidates with unresolved Commencement and appends them when only warnings exist', () => {
    const { store, intake } = setup();
    try {
      const captured = intake.capture(resolve(PARTIAL_FIXTURE_DIR, 'capture.json'));
      const validated = intake.validate(captured.captureId);
      expect(validated.candidateRecordId).not.toBeNull();
      expect(validated.findingCounts.error).toBe(0);
      expect(validated.findings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ layer: 'adapter', ruleId: 'T-BR-R18', severity: 'warning' }),
        ]),
      );
      const appended = intake.append(captured.captureId);
      expect(appended.alreadyAppended).toBe(false);
      const textVersionRecord = store.listByKind(RECORD_KINDS.textVersion)[0];
      const textVersion = textVersionRecord?.payload as TextVersion;
      const commencement = textVersion.temporalAssertions.find(
        (assertion) => assertion.role === 'commencement',
      );
      expect(commencement).toMatchObject({
        resolutionState: 'unresolved',
        value: { kind: 'unknown' },
        ruleId: 'T-BR-R18',
      });
    } finally {
      store.close();
    }
  });

  it('preserves a pre-commencement retification as a distinct artefact and corrected Text version', () => {
    const { store, intake } = setup();
    try {
      const original = intake.capture(resolve(FIXTURE_DIR, 'capture.json'));
      intake.validate(original.captureId);
      intake.append(original.captureId);
      const originalVersion = store.listByKind(RECORD_KINDS.textVersion)[0]?.payload as TextVersion;

      const correctionManifest = copyFixture(RETIFICACAO_FIXTURE_DIR, {
        __ORIGINAL_CAPTURE_ID__: original.captureId,
      });
      const correctionCapture = intake.capture(correctionManifest);
      expect(correctionCapture.captureId).not.toBe(original.captureId);
      const validated = intake.validate(correctionCapture.captureId);
      expect(validated.classification.correction).toMatchObject({
        policyRuleId: 'E-BR-R01',
        classification: 'non_legal_correction',
        emitsCorrectedTextVersion: true,
      });
      expect(validated.classification.editorialStatus?.coreStatus).toBe('official_correction');
      expect(validated.correctionRecordId).not.toBeNull();
      expect(validated.findingCounts.error).toBe(0);

      const correctionRecords = store.listByKind(RECORD_KINDS.officialCorrection);
      expect(correctionRecords).toHaveLength(1);
      const correction = correctionRecords[0]?.payload as OfficialCorrectionPayload;
      expect(correction).toMatchObject({
        captureId: correctionCapture.captureId,
        originalCaptureId: original.captureId,
        policyRuleId: 'E-BR-R01',
        classification: 'non_legal_correction',
        emitsCorrectedTextVersion: true,
        originalTextVersionId: originalVersion.id,
      });
      const candidateRecord = store.listByKind(RECORD_KINDS.intakeCandidate)[1]
        ?.payload as IntakeCandidatePayload;
      expect(candidateRecord.correction?.correctedTextVersionId).toBe(
        correction.correctedTextVersionId,
      );

      const appended = intake.append(correctionCapture.captureId);
      expect(appended.appendedRecordCounts).toEqual({ text_version: 1 });
      const textVersions = store
        .listByKind(RECORD_KINDS.textVersion)
        .map((record) => record.payload as TextVersion);
      expect(textVersions).toHaveLength(2);
      expect(textVersions[0]).toEqual(originalVersion);
      const corrected = textVersions[1];
      expect(corrected?.id).toBe(correction.correctedTextVersionId);
      expect(corrected?.id).not.toBe(originalVersion.id);
      expect(corrected?.legalInstrumentId).toBe(originalVersion.legalInstrumentId);
      expect(corrected?.editorialStatus.coreStatus).toBe('official_correction');
      expect(store.listByKind(RECORD_KINDS.legalInstrument)).toHaveLength(1);
      expect(store.listByKind(RECORD_KINDS.coverageDeclaration)).toHaveLength(1);
    } finally {
      store.close();
    }
  });

  it('classifies a post-commencement republication as a Legal-change candidate without creating Legal changes', () => {
    const { store, intake } = setup();
    try {
      const original = intake.capture(resolve(FIXTURE_DIR, 'capture.json'));
      intake.validate(original.captureId);
      intake.append(original.captureId);
      const manifestPath = copyFixture(REPUBLICACAO_FIXTURE_DIR, {
        __ORIGINAL_CAPTURE_ID__: original.captureId,
      });
      const captured = intake.capture(manifestPath);
      const validated = intake.validate(captured.captureId);
      expect(validated.classification.correction).toMatchObject({
        policyRuleId: 'E-BR-R04',
        classification: 'legal_change_candidate',
        emitsCorrectedTextVersion: true,
      });
      expect(validated.candidateRecordId).not.toBeNull();
      const appended = intake.append(captured.captureId);
      expect(appended.appendedRecordCounts).toEqual({ text_version: 1 });
      expect(store.listByKind(RECORD_KINDS.textVersion)).toHaveLength(2);
      expect(store.listByKind('legal_change')).toEqual([]);
    } finally {
      store.close();
    }
  });

  it('keeps an unresolved correction classification explicit and emits no corrected Text version', () => {
    const { store, intake } = setup();
    try {
      const original = intake.capture(resolve(FIXTURE_DIR, 'capture.json'));
      // Deliberately do not validate/append the original Text version.
      const correctionManifest = copyFixture(RETIFICACAO_FIXTURE_DIR, {
        __ORIGINAL_CAPTURE_ID__: original.captureId,
      });
      const captured = intake.capture(correctionManifest);
      const validated = intake.validate(captured.captureId);
      expect(validated.classification.correction).toMatchObject({
        policyRuleId: 'E-BR-R07',
        classification: 'unresolved',
        emitsCorrectedTextVersion: false,
      });
      expect(validated.candidateRecordId).toBeNull();
      expect(validated.findings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            layer: 'source_conformance',
            ruleId: 'V-BR-R17',
            severity: 'warning',
          }),
        ]),
      );
      const correction = store.listByKind(RECORD_KINDS.officialCorrection)[0]
        ?.payload as OfficialCorrectionPayload;
      expect(correction).toMatchObject({
        policyRuleId: 'E-BR-R07',
        classification: 'unresolved',
        correctedTextVersionId: null,
      });
      expect(() => intake.append(captured.captureId)).toThrow(/no appendable candidate/);
      expect(store.listByKind(RECORD_KINDS.textVersion)).toEqual([]);
    } finally {
      store.close();
    }
  });

  it('rejects checksum mismatches without writing artefacts or capture records', () => {
    const { store, artefacts, intake } = setup();
    try {
      const manifestPath = copyFixture(FIXTURE_DIR);
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
        capture: { sha256: string };
      };
      manifest.capture.sha256 = '0'.repeat(64);
      writeFileSync(manifestPath, JSON.stringify(manifest));
      expect(() => intake.capture(manifestPath)).toThrow(/SHA-256 mismatch/);
      expect(store.listCaptures()).toEqual([]);
      expect(existsSync(join(dirname(manifestPath), 'source.html'))).toBe(true);
      expect(artefacts.has('0'.repeat(64))).toBe(false);
    } finally {
      store.close();
    }
  });

  it('rejects capturing or validating with an unknown capture ID and mismatched adapter version', () => {
    const { store, intake } = setup();
    try {
      expect(() => intake.validate('missing-capture')).toThrow(/Unknown capture/);
      expect(() => intake.findings('missing-capture')).toThrow(/Unknown capture/);
      expect(() => intake.append('missing-capture')).toThrow(/Unknown capture/);
    } finally {
      store.close();
    }
  });

  it('blocks append when a validated candidate carries an error finding', () => {
    const dataDir = join(makeTempDir(), 'data');
    const store = openLocalStore(dataDir);
    const baseAdapter = createBrazilAdapter();
    const adapter = {
      ...baseAdapter,
      validateCandidate(input: Parameters<typeof baseAdapter.validateCandidate>[0]) {
        return [
          ...baseAdapter.validateCandidate(input),
          {
            layer: 'adapter' as const,
            ruleId: 'V-BR-R99',
            severity: 'error' as const,
            message: 'Forced blocking error for test coverage.',
            subject: { kind: 'candidate', ref: input.captureId },
            resolvingEvidence: null,
          },
        ];
      },
    };
    const intake = createIntakeService({
      store,
      artefacts: createFileArtefactStore(join(dataDir, 'artefacts')),
      adapter,
      ids: deterministicIds(),
    });
    try {
      const captured = intake.capture(resolve(FIXTURE_DIR, 'capture.json'));
      const validated = intake.validate(captured.captureId);
      expect(validated.candidateRecordId).not.toBeNull();
      expect(validated.findingCounts.error).toBe(1);
      expect(validated.findings).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ ruleId: 'V-BR-R99', severity: 'error' }),
        ]),
      );
      expect(() => intake.append(captured.captureId)).toThrow(/blocking error finding/);
      expect(store.listByKind(RECORD_KINDS.textVersion)).toEqual([]);
      expect(store.listByKind(RECORD_KINDS.intakeCandidate)).toHaveLength(1);
    } finally {
      store.close();
    }
  });

  it('rejects update/delete of staged provenance at the SQLite layer', () => {
    const dataDir = join(makeTempDir(), 'data');
    const store = openLocalStore(dataDir);
    const artefacts = createFileArtefactStore(join(dataDir, 'artefacts'));
    const intake = createIntakeService({
      store,
      artefacts,
      adapter: createBrazilAdapter(),
      ids: deterministicIds(),
    });
    const captured = intake.capture(resolve(FIXTURE_DIR, 'capture.json'));
    intake.validate(captured.captureId);
    store.close();

    const db = new DatabaseSync(join(dataDir, 'difflaw.sqlite'));
    try {
      expect(() => db.exec('DELETE FROM source_captures')).toThrow(/append-only/);
      expect(() => db.exec("UPDATE records SET kind = 'changed'")).toThrow(/append-only/);
      expect(() => db.exec('DELETE FROM records')).toThrow(/append-only/);
    } finally {
      db.close();
    }
  });
});
