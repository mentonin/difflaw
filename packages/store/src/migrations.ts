import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

export const DEFAULT_MIGRATIONS_DIR = fileURLToPath(new URL('../migrations', import.meta.url));
export const MIGRATIONS_TABLE = 'schema_migrations';

export interface Migration {
  id: string;
  filename: string;
  sql: string;
  checksum: string;
}

export interface MigrationRunResult {
  applied: string[];
  alreadyApplied: string[];
}

export interface MigrationCheckResult {
  ok: boolean;
  applied: string[];
  pending: string[];
  errors: string[];
}

function checksum(content: string): string {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}

export function loadMigrations(migrationsDir: string = DEFAULT_MIGRATIONS_DIR): Migration[] {
  if (!existsSync(migrationsDir)) {
    throw new Error(`Migrations directory does not exist: ${migrationsDir}`);
  }

  const filenames = readdirSync(migrationsDir)
    .filter((filename) => filename.endsWith('.sql'))
    .sort();

  let previousNumber = -1;
  const migrations: Migration[] = [];
  for (const filename of filenames) {
    const match = /^(\d{4})_[a-z0-9-]+\.sql$/.exec(filename);
    if (!match?.[1]) {
      throw new Error(`Migration filename must match NNNN_name.sql: ${filename}`);
    }
    const number = Number.parseInt(match[1], 10);
    if (number <= previousNumber) {
      throw new Error(`Migration filenames must be strictly ordered: ${filename}`);
    }
    previousNumber = number;
    const sql = readFileSync(join(migrationsDir, filename), 'utf8');
    migrations.push({
      id: filename.slice(0, -'.sql'.length),
      filename,
      sql,
      checksum: checksum(sql),
    });
  }

  return migrations;
}

function ensureMigrationsTable(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS ${MIGRATIONS_TABLE} (
      id TEXT PRIMARY KEY NOT NULL,
      checksum TEXT NOT NULL,
      applied_at TEXT NOT NULL
    )
  `);
}

function readAppliedMigrations(db: DatabaseSync): Array<{ id: string; checksum: string }> {
  const rows = db
    .prepare(`SELECT id, checksum FROM ${MIGRATIONS_TABLE} ORDER BY id`)
    .all() as Array<{ id: string; checksum: string }>;
  return rows.map((row) => ({ id: row.id, checksum: row.checksum }));
}

function verifyAppliedMigrations(
  migrations: Migration[],
  applied: Array<{ id: string; checksum: string }>,
): string[] {
  const errors: string[] = [];
  const migrationById = new Map(migrations.map((migration) => [migration.id, migration]));

  for (const record of applied) {
    const migration = migrationById.get(record.id);
    if (!migration) {
      errors.push(`Applied migration is missing from migrations directory: ${record.id}`);
      continue;
    }
    if (migration.checksum !== record.checksum) {
      errors.push(`Checksum mismatch for applied migration: ${record.id}`);
    }
  }

  return errors;
}

export function migrateDatabase(
  databasePath: string,
  migrationsDir: string = DEFAULT_MIGRATIONS_DIR,
): MigrationRunResult {
  const migrations = loadMigrations(migrationsDir);
  mkdirSync(dirname(databasePath), { recursive: true });

  const db = new DatabaseSync(databasePath);
  try {
    ensureMigrationsTable(db);
    const applied = readAppliedMigrations(db);
    const verificationErrors = verifyAppliedMigrations(migrations, applied);
    if (verificationErrors.length > 0) {
      throw new Error(verificationErrors.join('; '));
    }

    const appliedIds = new Set(applied.map((row) => row.id));
    const pending = migrations.filter((migration) => !appliedIds.has(migration.id));
    const insert = db.prepare(
      `INSERT INTO ${MIGRATIONS_TABLE} (id, checksum, applied_at) VALUES (?, ?, ?)`,
    );

    for (const migration of pending) {
      db.exec('BEGIN');
      try {
        if (migration.sql.trim().length > 0) {
          db.exec(migration.sql);
        }
        insert.run(migration.id, migration.checksum, new Date().toISOString());
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }

    return {
      applied: pending.map((migration) => migration.id),
      alreadyApplied: applied.map((row) => row.id),
    };
  } finally {
    db.close();
  }
}

export function checkDatabase(
  databasePath: string,
  migrationsDir: string = DEFAULT_MIGRATIONS_DIR,
): MigrationCheckResult {
  const migrations = loadMigrations(migrationsDir);
  if (!existsSync(databasePath)) {
    return {
      ok: false,
      applied: [],
      pending: migrations.map((migration) => migration.id),
      errors: [`Database does not exist: ${databasePath}`],
    };
  }

  const db = new DatabaseSync(databasePath);
  try {
    const table = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
      .get(MIGRATIONS_TABLE) as { name?: string } | undefined;
    if (!table?.name) {
      return {
        ok: false,
        applied: [],
        pending: migrations.map((migration) => migration.id),
        errors: [`Migration tracking table is missing: ${MIGRATIONS_TABLE}`],
      };
    }

    const applied = readAppliedMigrations(db);
    const errors = verifyAppliedMigrations(migrations, applied);
    const appliedIds = new Set(applied.map((row) => row.id));
    const pending = migrations
      .filter((migration) => !appliedIds.has(migration.id))
      .map((migration) => migration.id);

    for (const migrationId of pending) {
      errors.push(`Pending migration: ${migrationId}`);
    }

    return {
      ok: errors.length === 0 && pending.length === 0,
      applied: applied.map((row) => row.id),
      pending,
      errors,
    };
  } finally {
    db.close();
  }
}
