import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

interface Violation {
  rule: { name: string };
  from: string;
  to: string;
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEPCRUISE_BIN = resolve(ROOT, 'node_modules/.bin/depcruise');
const CONFIG_PATH = resolve(ROOT, 'dependency-cruiser.cjs');

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function runDepCruise(cwd: string, targets: string[]): Violation[] {
  const result = spawnSync(
    DEPCRUISE_BIN,
    [...targets, '--config', CONFIG_PATH, '--output-type', 'json'],
    { cwd, encoding: 'utf8' },
  );
  if (!result.stdout) {
    throw new Error(`dependency-cruiser produced no output: ${result.stderr}`);
  }
  const parsed = JSON.parse(result.stdout) as { summary: { violations: Violation[] } };
  return parsed.summary.violations;
}

function violationRuleNames(files: Record<string, string>): string[] {
  const dir = mkdtempSync(join(tmpdir(), 'difflaw-architecture-'));
  tempDirs.push(dir);
  for (const [relativePath, content] of Object.entries(files)) {
    const absolutePath = join(dir, relativePath);
    mkdirSync(dirname(absolutePath), { recursive: true });
    writeFileSync(absolutePath, content);
  }
  const targets = ['apps', 'packages'].filter((target) =>
    Object.keys(files).some((file) => file.startsWith(`${target}/`)),
  );
  const violations = runDepCruise(dir, targets);
  return violations.map((violation) => violation.rule.name);
}

function expectViolation(files: Record<string, string>, ruleName: string): void {
  const rules = violationRuleNames(files);
  expect(rules).toContain(ruleName);
}

function listTypeScriptFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listTypeScriptFiles(fullPath));
    } else if (entry.name.endsWith('.ts')) {
      files.push(fullPath);
    }
  }
  return files;
}

describe('architecture boundaries', () => {
  it('keeps Brazilian vocabulary and rule IDs out of core', () => {
    const forbidden = [
      /T-BR-/,
      /S-BR-/,
      /E-BR-/,
      /Constituição/i,
      /America\/Sao_Paulo/,
      /\borgao\b/i,
      /\bartigo\b/i,
      /\bparagrafo\b/i,
      /\binciso\b/i,
    ];
    for (const file of listTypeScriptFiles(resolve(ROOT, 'packages/core/src'))) {
      const source = readFileSync(file, 'utf8');
      for (const pattern of forbidden) {
        expect(source, `${file} matches ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it('passes on the repository source graph', () => {
    expect(runDepCruise(ROOT, ['packages', 'apps'])).toEqual([]);
  });

  it('rejects core importing Node built-ins, storage, and HTTP modules', () => {
    expectViolation(
      {
        'packages/core/src/index.ts': `
          import { readFileSync } from 'node:fs';
          import { DatabaseSync } from 'node:sqlite';
          import { createServer } from 'node:http';
          export { readFileSync, DatabaseSync, createServer };
        `,
      },
      'core-no-node-builtins',
    );
  });

  it('rejects core importing external UI dependencies', () => {
    expectViolation(
      {
        'package.json': JSON.stringify({
          name: 'architecture-fixture',
          private: true,
          dependencies: { react: '18.0.0' },
        }),
        'node_modules/react/package.json': JSON.stringify({
          name: 'react',
          version: '18.0.0',
          main: 'index.js',
        }),
        'node_modules/react/index.js': 'export {};\n',
        'packages/core/src/index.ts': `import 'react';\nexport {};\n`,
      },
      'core-no-external-dependencies',
    );
  });

  it('rejects core importing another workspace package', () => {
    expectViolation(
      {
        'packages/core/src/index.ts': `import '../../store/src/index.ts';\nexport {};\n`,
        'packages/store/src/index.ts': 'export {};\n',
      },
      'core-no-workspace-dependencies',
    );
  });

  it('rejects an adapter importing another adapter', () => {
    expectViolation(
      {
        'packages/adapters/brazil/src/index.ts': `import '../../other/src/index.ts';\nexport {};\n`,
        'packages/adapters/other/src/index.ts': 'export {};\n',
      },
      'adapter-brazil-no-other-adapters',
    );
  });

  it('rejects an adapter importing a package outside core and adapter-contract', () => {
    expectViolation(
      {
        'packages/adapters/brazil/src/index.ts': `import '../../../store/src/index.ts';\nexport {};\n`,
        'packages/store/src/index.ts': 'export {};\n',
      },
      'adapters-only-core-and-contract',
    );
  });

  it('rejects reading importing a store implementation', () => {
    expectViolation(
      {
        'packages/reading/src/index.ts': `import '../../store/src/index.ts';\nexport {};\n`,
        'packages/store/src/index.ts': 'export {};\n',
      },
      'reading-allowed-dependencies',
    );
  });

  it('rejects comparison importing an adapter-specific package', () => {
    expectViolation(
      {
        'packages/comparison/src/index.ts': `import '../../adapters/brazil/src/index.ts';\nexport {};\n`,
        'packages/adapters/brazil/src/index.ts': 'export {};\n',
      },
      'comparison-allowed-dependencies',
    );
  });

  it('rejects the store importing a derived service', () => {
    expectViolation(
      {
        'packages/store/src/index.ts': `import '../../reading/src/index.ts';\nexport {};\n`,
        'packages/reading/src/index.ts': 'export {};\n',
      },
      'store-allowed-dependencies',
    );
  });

  it('rejects intake importing presentation', () => {
    expectViolation(
      {
        'packages/intake/src/index.ts': `import '../../presentation/src/index.ts';\nexport {};\n`,
        'packages/presentation/src/index.ts': 'export {};\n',
      },
      'intake-allowed-dependencies',
    );
  });

  it('rejects client-contract importing a workspace package', () => {
    expectViolation(
      {
        'packages/client-contract/src/index.ts': `import '../../core/src/index.ts';\nexport {};\n`,
        'packages/core/src/index.ts': 'export {};\n',
      },
      'client-contract-no-workspace-dependencies',
    );
  });

  it('rejects presentation importing core', () => {
    expectViolation(
      {
        'packages/presentation/src/index.ts': `import '../../core/src/index.ts';\nexport {};\n`,
        'packages/core/src/index.ts': 'export {};\n',
      },
      'presentation-only-client-contract',
    );
  });

  it('rejects the CLI importing a backend package', () => {
    expectViolation(
      {
        'apps/cli/src/main.ts': 'export {};\n',
        'apps/cli/src/usage.ts': `import '../../../packages/reading/src/index.ts';\nexport {};\n`,
        'packages/reading/src/index.ts': 'export {};\n',
      },
      'cli-allowed-dependencies',
    );
  });

  it('rejects the CLI importing local-client outside its composition root', () => {
    expectViolation(
      {
        'apps/cli/src/main.ts': 'export {};\n',
        'apps/cli/src/usage.ts': `import '../../../packages/local-client/src/index.ts';\nexport {};\n`,
        'packages/local-client/src/index.ts': 'export {};\n',
      },
      'cli-local-client-only-composition-root',
    );
  });

  it('rejects the backend CLI importing a reader package', () => {
    expectViolation(
      {
        'apps/backend-cli/src/main.ts': `import '../../../packages/reading/src/index.ts';\nexport {};\n`,
        'packages/reading/src/index.ts': 'export {};\n',
      },
      'backend-cli-allowed-dependencies',
    );
  });

  it('rejects the backend CLI importing backend packages outside its composition root', () => {
    expectViolation(
      {
        'apps/backend-cli/src/main.ts': 'export {};\n',
        'apps/backend-cli/src/usage.ts': `import '../../../packages/intake/src/index.ts';\nexport {};\n`,
        'packages/intake/src/index.ts': 'export {};\n',
      },
      'backend-cli-composition-root-only',
    );
  });

  it('rejects the reader CLI importing the backend CLI', () => {
    expectViolation(
      {
        'apps/cli/src/main.ts': `import '../../backend-cli/src/usage.ts';\nexport {};\n`,
        'apps/backend-cli/src/usage.ts': 'export const USAGE = "";\n',
      },
      'cli-no-app-imports',
    );
  });

  it('rejects a workspace package importing an app', () => {
    expectViolation(
      {
        'packages/reading/src/index.ts': `import '../../../apps/cli/src/main.ts';\nexport {};\n`,
        'apps/cli/src/main.ts': 'export {};\n',
      },
      'no-package-imports-app',
    );
  });

  it('rejects local-client importing a disallowed workspace package', () => {
    expectViolation(
      {
        'packages/local-client/src/index.ts': `import '../../intake/src/index.ts';\nexport {};\n`,
        'packages/intake/src/index.ts': 'export {};\n',
      },
      'local-client-allowed-dependencies',
    );
  });
});
