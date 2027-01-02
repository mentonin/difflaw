import { createUuidV7Minter } from '@difflaw/core';
import { createBrazilAdapter } from '@difflaw/adapter-brazil';
import { createIntakeService } from '@difflaw/intake';
import {
  createFileArtefactStore,
  openLocalStore,
  resolveArtefactsDir,
  resolveDataDir,
} from '@difflaw/store';
import { USAGE } from './usage.js';

export interface BackendCliIo {
  readonly stdout?: (line: string) => void;
  readonly stderr?: (line: string) => void;
  readonly env?: NodeJS.ProcessEnv;
}

export function runBackendCli(argv: ReadonlyArray<string>, io: BackendCliIo = {}): number {
  const stdout = io.stdout ?? ((line: string) => console.log(line));
  const stderr = io.stderr ?? ((line: string) => console.error(line));
  const env = io.env ?? process.env;
  const args = argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    stdout(USAGE);
    return 0;
  }
  const command = args[0];
  if (!['capture', 'validate', 'findings', 'append'].includes(command as string)) {
    stderr(`Unsupported command: ${command}`);
    stderr('');
    stderr(USAGE);
    return 1;
  }
  const argument = args[1];
  if (!argument) {
    stderr(`Missing argument for ${command}`);
    stderr('');
    stderr(USAGE);
    return 1;
  }
  if (args.length > 2) {
    stderr(`Unexpected argument: ${args[2]}`);
    stderr('');
    stderr(USAGE);
    return 1;
  }

  const dataDir = resolveDataDir(env);
  let store: ReturnType<typeof openLocalStore> | null = null;
  try {
    store = openLocalStore(dataDir);
    const intake = createIntakeService({
      store,
      artefacts: createFileArtefactStore(resolveArtefactsDir(dataDir)),
      adapter: createBrazilAdapter(),
      ids: createUuidV7Minter(),
    });

    if (command === 'capture') {
      const result = intake.capture(argument);
      stdout(
        result.alreadyCaptured
          ? `Already captured: ${result.captureId}`
          : `Capture: ${result.captureId}`,
      );
      stdout(`SHA-256: ${result.sha256}`);
      stdout(`Content hash: ${result.contentHash}`);
      return 0;
    }

    if (command === 'validate') {
      const result = intake.validate(argument);
      stdout(
        result.alreadyValidated
          ? `Already validated: ${result.captureId}`
          : `Validated: ${result.captureId}`,
      );
      const editorial = result.classification.editorialStatus;
      stdout(
        `Classification: recognised=${result.classification.recognised} sourceRole=${result.classification.sourceRole} artefactKind=${result.classification.artefactKind} editorial=${editorial ? `${editorial.localStatus}/${editorial.coreStatus}` : 'none'}`,
      );
      if (result.classification.correction) {
        stdout(
          `Correction: rule=${result.classification.correction.policyRuleId} classification=${result.classification.correction.classification} emitsTextVersion=${result.classification.correction.emitsCorrectedTextVersion}`,
        );
      }
      stdout(`Candidate: ${result.candidateRecordId ?? 'none'}`);
      stdout(`Correction record: ${result.correctionRecordId ?? 'none'}`);
      stdout(
        `Findings: error=${result.findingCounts.error} warning=${result.findingCounts.warning} info=${result.findingCounts.info} total=${result.findings.length}`,
      );
      return 0;
    }

    if (command === 'findings') {
      const findings = intake.findings(argument);
      if (findings.length === 0) {
        stdout('No findings');
        return 0;
      }
      for (const finding of findings) {
        const evidence = finding.resolvingEvidence
          ? ` (Resolving evidence: ${finding.resolvingEvidence})`
          : '';
        stdout(
          `[${finding.layer}] ${finding.severity} ${finding.ruleId} ${finding.subject.kind}:${finding.subject.ref} — ${finding.message}${evidence}`,
        );
      }
      return 0;
    }

    const result = intake.append(argument);
    if (result.alreadyAppended) {
      stdout(`Already appended: ${result.captureId}`);
      return 0;
    }
    stdout(`Appended: ${result.captureId}`);
    const counts = Object.entries(result.appendedRecordCounts)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([kind, count]) => `${kind}=${count}`)
      .join(' ');
    stdout(`Appended records: ${counts}`);
    stdout(`Record IDs: ${result.recordIds.join(', ')}`);
    return 0;
  } catch (error) {
    stderr(`Error: ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  } finally {
    store?.close();
  }
}
