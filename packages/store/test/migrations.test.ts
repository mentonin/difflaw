import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ARTEFACTS_DIRNAME,
  DATABASE_FILENAME,
  resolveArtefactsDir,
  resolveDatabasePath,
  resolveDataDir,
} from '../src/data-dir.js';
import {
  checkDatabase,
  DEFAULT_MIGRATIONS_DIR,
  MIGRATIONS_TABLE,
  migrateDatabase,
} from '../src/migrations.js';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'difflaw-store-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe('data directory conventions', () => {
  it('uses the XDG data home by default', () => {
    expect(resolveDataDir({ XDG_DATA_HOME: '/tmp/example-xdg' } as NodeJS.ProcessEnv)).toBe(
      '/tmp/example-xdg/difflaw',
    );
  });

  it('falls back to ~/.local/share when XDG_DATA_HOME is unset', () => {
    expect(resolveDataDir({} as NodeJS.ProcessEnv)).toBe(
      join(homedir(), '.local', 'share', 'difflaw'),
    );
  });

  it('allows DIFFLAW_DATA_DIR to override the XDG default', () => {
    expect(
      resolveDataDir({
        XDG_DATA_HOME: '/tmp/example-xdg',
        DIFFLAW_DATA_DIR: '/tmp/example-override',
      } as NodeJS.ProcessEnv),
    ).toBe('/tmp/example-override');
  });

  it('reserves the database and artefact filenames', () => {
    const dataDir = '/tmp/example-data';
    expect(resolveDatabasePath(dataDir)).toBe(join(dataDir, DATABASE_FILENAME));
    expect(resolveArtefactsDir(dataDir)).toBe(join(dataDir, ARTEFACTS_DIRNAME));
  });
});

describe('SQLite migration scaffolding', () => {
  it('creates a database, applies the baseline migration, and is idempotent', () => {
    const databasePath = join(makeTempDir(), 'data', DATABASE_FILENAME);

    const firstRun = migrateDatabase(databasePath, DEFAULT_MIGRATIONS_DIR);
    expect(firstRun.applied).toEqual([
      '0001_baseline',
      '0002_authoritative-records',
      '0003_staged-intake',
    ]);
    expect(firstRun.alreadyApplied).toEqual([]);
    expect(existsSync(databasePath)).toBe(true);

    const secondRun = migrateDatabase(databasePath, DEFAULT_MIGRATIONS_DIR);
    expect(secondRun.applied).toEqual([]);
    expect(secondRun.alreadyApplied).toEqual([
      '0001_baseline',
      '0002_authoritative-records',
      '0003_staged-intake',
    ]);

    const check = checkDatabase(databasePath, DEFAULT_MIGRATIONS_DIR);
    expect(check.ok).toBe(true);
    expect(check.applied).toEqual([
      '0001_baseline',
      '0002_authoritative-records',
      '0003_staged-intake',
    ]);
    expect(check.pending).toEqual([]);
    expect(check.errors).toEqual([]);
  });

  it('applies forward-only migrations and reports pending migrations', () => {
    const root = makeTempDir();
    const migrationsDir = join(root, 'migrations');
    mkdirSync(migrationsDir);
    writeFileSync(join(migrationsDir, '0001_baseline.sql'), '-- baseline\n');
    const databasePath = join(root, 'difflaw.sqlite');

    expect(migrateDatabase(databasePath, migrationsDir).applied).toEqual(['0001_baseline']);

    writeFileSync(
      join(migrationsDir, '0002_probe.sql'),
      'CREATE TABLE migration_probe (id INTEGER PRIMARY KEY NOT NULL);\n',
    );
    const pendingCheck = checkDatabase(databasePath, migrationsDir);
    expect(pendingCheck.ok).toBe(false);
    expect(pendingCheck.pending).toEqual(['0002_probe']);

    const upgrade = migrateDatabase(databasePath, migrationsDir);
    expect(upgrade.applied).toEqual(['0002_probe']);
    expect(upgrade.alreadyApplied).toEqual(['0001_baseline']);

    const db = new DatabaseSync(databasePath);
    try {
      const tables = db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
        .all() as Array<{ name: string }>;
      expect(tables.map((table) => table.name)).toContain('migration_probe');
      const appliedRows = db
        .prepare(`SELECT id FROM ${MIGRATIONS_TABLE} ORDER BY id`)
        .all() as Array<{
        id: string;
      }>;
      expect(appliedRows.map((row) => row.id)).toEqual(['0001_baseline', '0002_probe']);
    } finally {
      db.close();
    }
    expect(checkDatabase(databasePath, migrationsDir).ok).toBe(true);
  });

  it('upgrades a database created at the previous migration state to staged intake', () => {
    const root = makeTempDir();
    const migrationsDir = join(root, 'migrations');
    mkdirSync(migrationsDir);
    copyFileSync(
      join(DEFAULT_MIGRATIONS_DIR, '0001_baseline.sql'),
      join(migrationsDir, '0001_baseline.sql'),
    );
    copyFileSync(
      join(DEFAULT_MIGRATIONS_DIR, '0002_authoritative-records.sql'),
      join(migrationsDir, '0002_authoritative-records.sql'),
    );
    const databasePath = join(root, 'difflaw.sqlite');
    expect(migrateDatabase(databasePath, migrationsDir).applied).toEqual([
      '0001_baseline',
      '0002_authoritative-records',
    ]);

    copyFileSync(
      join(DEFAULT_MIGRATIONS_DIR, '0003_staged-intake.sql'),
      join(migrationsDir, '0003_staged-intake.sql'),
    );
    const upgrade = migrateDatabase(databasePath, migrationsDir);
    expect(upgrade.applied).toEqual(['0003_staged-intake']);
    expect(upgrade.alreadyApplied).toEqual(['0001_baseline', '0002_authoritative-records']);
    const db = new DatabaseSync(databasePath);
    try {
      const tables = db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
        .all() as Array<{ name: string }>;
      expect(tables.map((table) => table.name)).toContain('source_captures');
      expect(tables.map((table) => table.name)).toContain('records');
    } finally {
      db.close();
    }
  });

  it('detects missing databases and modified applied migrations', () => {
    const root = makeTempDir();
    const migrationsDir = join(root, 'migrations');
    mkdirSync(migrationsDir);
    writeFileSync(join(migrationsDir, '0001_baseline.sql'), '-- baseline\n');
    const databasePath = join(root, 'difflaw.sqlite');

    const missing = checkDatabase(databasePath, migrationsDir);
    expect(missing.ok).toBe(false);
    expect(missing.errors).toHaveLength(1);

    migrateDatabase(databasePath, migrationsDir);
    writeFileSync(join(migrationsDir, '0001_baseline.sql'), '-- changed after apply\n');

    const modified = checkDatabase(databasePath, migrationsDir);
    expect(modified.ok).toBe(false);
    expect(modified.errors).toContain('Checksum mismatch for applied migration: 0001_baseline');
    expect(() => migrateDatabase(databasePath, migrationsDir)).toThrow(/Checksum mismatch/);
  });
});
