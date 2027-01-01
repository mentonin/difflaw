#!/usr/bin/env node
import { resolveDatabasePath, resolveDataDir } from './data-dir.js';
import { checkDatabase, migrateDatabase } from './migrations.js';

function main(argv: string[]): number {
  const command = argv[2];
  const dataDir = resolveDataDir();
  const databasePath = resolveDatabasePath(dataDir);

  if (command === 'migrate') {
    try {
      const result = migrateDatabase(databasePath);
      if (result.applied.length === 0) {
        console.log(`Database is up to date: ${databasePath}`);
      } else {
        console.log(
          `Applied ${result.applied.length} migration(s) to ${databasePath}: ${result.applied.join(', ')}`,
        );
      }
      return 0;
    } catch (error) {
      console.error(`Migration failed: ${error instanceof Error ? error.message : String(error)}`);
      return 1;
    }
  }

  if (command === 'check') {
    const result = checkDatabase(databasePath);
    if (result.ok) {
      console.log(`Migration state OK: ${databasePath}`);
      return 0;
    }
    console.error(`Migration check failed: ${databasePath}`);
    for (const error of result.errors) {
      console.error(`- ${error}`);
    }
    return 1;
  }

  console.error('Usage: db-cli <migrate|check>');
  return 1;
}

process.exitCode = main(process.argv);
