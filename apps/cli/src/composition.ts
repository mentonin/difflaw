import { createLocalClient } from '@difflaw/local-client';
import { renderPointInTimeReading } from '@difflaw/presentation';
import { USAGE } from './usage.js';

export interface ReaderCliIo {
  readonly stdout?: (line: string) => void;
  readonly stderr?: (line: string) => void;
  readonly env?: NodeJS.ProcessEnv;
}

function parseReadArgs(
  args: ReadonlyArray<string>,
): { readonly selection: string; readonly at: string; readonly provision?: string } | string {
  let selection: string | null = null;
  let at: string | null = null;
  let provision: string | null = null;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] as string;
    if (arg === '--at') {
      const value = args[index + 1];
      if (!value || value.startsWith('-')) {
        return 'Missing date value after --at';
      }
      if (at !== null) {
        return '--at may be given only once';
      }
      at = value;
      index += 1;
      continue;
    }
    if (arg === '--provision') {
      const value = args[index + 1];
      if (!value || value.startsWith('-')) {
        return 'Missing reference value after --provision';
      }
      if (provision !== null) {
        return '--provision may be given only once';
      }
      provision = value;
      index += 1;
      continue;
    }
    if (arg.startsWith('-')) {
      return `Unsupported flag: ${arg}`;
    }
    if (selection !== null) {
      return `Unexpected argument: ${arg}`;
    }
    selection = arg;
  }
  if (!selection) {
    return 'Missing selection';
  }
  if (!at) {
    return 'Missing required --at <date> option';
  }
  return provision === null ? { selection, at } : { selection, at, provision };
}

export async function runReaderCli(
  argv: ReadonlyArray<string>,
  io: ReaderCliIo = {},
): Promise<number> {
  const stdout = io.stdout ?? ((line: string) => console.log(line));
  const stderr = io.stderr ?? ((line: string) => console.error(line));
  const env = io.env ?? process.env;
  const args = argv.slice(2);

  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    stdout(USAGE);
    return 0;
  }
  if (args[0] !== 'read') {
    stderr(`Unsupported command: ${args[0]}`);
    stderr('');
    stderr(USAGE);
    return 1;
  }
  const parsed = parseReadArgs(args.slice(1));
  if (typeof parsed === 'string') {
    stderr(parsed);
    stderr('');
    stderr(USAGE);
    return 1;
  }

  let client: ReturnType<typeof createLocalClient> | null = null;
  try {
    client = createLocalClient({ env });
    const result = await client.readPointInTime({
      selection: parsed.selection,
      queryPosition: parsed.at,
      ...(parsed.provision !== undefined ? { provision: parsed.provision } : {}),
    });
    stdout(renderPointInTimeReading(result));
    return 0;
  } catch (error) {
    stderr(`Error: ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  } finally {
    client?.close();
  }
}
