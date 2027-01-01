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
  if (args[0] !== 'ingest') {
    stderr(`Unsupported command: ${args[0]}`);
    stderr('');
    stderr(USAGE);
    return 1;
  }
  const fixtureDir = args[1];
  if (!fixtureDir) {
    stderr('Missing <fixture-dir>');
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
    const result = intake.ingestFixtureDirectory(fixtureDir);
    if (result.alreadyIngested) {
      stdout(`Already ingested: ${result.fixture}`);
    } else {
      stdout(`Ingested: ${result.fixture}`);
      stdout(
        `Appended records: legal_instrument=${result.appendedRecordCounts.legal_instrument} text_version=${result.appendedRecordCounts.text_version} coverage_declaration=${result.appendedRecordCounts.coverage_declaration}`,
      );
    }
    stdout(`Instrument: ${result.instrumentCitationLabel}`);
    stdout(`Legal instrument record: ${result.legalInstrumentRecordId}`);
    stdout(`Text version record: ${result.textVersionRecordId}`);
    stdout(`Coverage declaration record: ${result.coverageDeclarationRecordId}`);
    stdout(`Capture record: ${result.captureId}`);
    return 0;
  } catch (error) {
    stderr(`Error: ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  } finally {
    store?.close();
  }
}
