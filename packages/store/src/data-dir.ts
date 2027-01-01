import { homedir } from 'node:os';
import { join } from 'node:path';

export const DATABASE_FILENAME = 'difflaw.sqlite';
export const ARTEFACTS_DIRNAME = 'artefacts';

export function resolveDataDir(env: NodeJS.ProcessEnv = process.env): string {
  const override = env.DIFFLAW_DATA_DIR?.trim();
  if (override) {
    return override;
  }

  const xdgDataHome = env.XDG_DATA_HOME?.trim();
  const baseDir = xdgDataHome || join(homedir(), '.local', 'share');
  return join(baseDir, 'difflaw');
}

export function resolveDatabasePath(dataDir: string): string {
  return join(dataDir, DATABASE_FILENAME);
}

export function resolveArtefactsDir(dataDir: string): string {
  return join(dataDir, ARTEFACTS_DIRNAME);
}
