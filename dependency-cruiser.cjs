const fs = require('node:fs');
const path = require('node:path');

const adaptersDir = path.join(__dirname, 'packages/adapters');
const adapterNames = fs.existsSync(adaptersDir)
  ? fs
      .readdirSync(adaptersDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort()
  : [];

const adapterRules = adapterNames.map((adapter) => ({
  name: `adapter-${adapter}-no-other-adapters`,
  severity: 'error',
  comment: 'Adapters must never import another adapter package.',
  from: { path: `^packages/adapters/${adapter}/src/` },
  to: { path: `^packages/adapters/(?!${adapter}/)` },
}));

module.exports = {
  forbidden: [
    {
      name: 'core-no-node-builtins',
      severity: 'error',
      comment: 'The core package must not import Node built-ins, storage, HTTP, or UI layers.',
      from: { path: '^packages/core/src/' },
      to: { dependencyTypes: ['core'] },
    },
    {
      name: 'core-no-external-dependencies',
      severity: 'error',
      comment:
        'The core package must remain a pure TypeScript library without runtime dependencies.',
      from: { path: '^packages/core/src/' },
      to: { dependencyTypes: ['npm', 'npm-dev', 'npm-optional', 'npm-peer'] },
    },
    {
      name: 'core-no-workspace-dependencies',
      severity: 'error',
      comment: 'The core package must not import any other workspace package.',
      from: { path: '^packages/core/src/' },
      to: { path: '^packages/', pathNot: '^packages/core/' },
    },
    {
      name: 'adapters-only-core-and-contract',
      severity: 'error',
      comment: 'Adapters may depend only on core and adapter-contract.',
      from: { path: '^packages/adapters/[^/]+/src/' },
      to: {
        path: '^packages/',
        pathNot: ['^packages/(core|adapter-contract)/', '^packages/adapters/'],
      },
    },
    ...adapterRules,
    {
      name: 'reading-allowed-dependencies',
      severity: 'error',
      comment: 'Reading may depend only on core and adapter-contract.',
      from: { path: '^packages/reading/src/' },
      to: {
        path: '^packages/',
        pathNot: '^packages/(core|adapter-contract|reading)/',
      },
    },
    {
      name: 'comparison-allowed-dependencies',
      severity: 'error',
      comment: 'Comparison may depend only on core, adapter-contract, and reading.',
      from: { path: '^packages/comparison/src/' },
      to: {
        path: '^packages/',
        pathNot: '^packages/(core|adapter-contract|reading|comparison)/',
      },
    },
    {
      name: 'store-allowed-dependencies',
      severity: 'error',
      comment: 'The store may depend only on core serialized types and identifiers.',
      from: { path: '^packages/store/src/' },
      to: { path: '^packages/', pathNot: '^packages/(core|store)/' },
    },
    {
      name: 'intake-allowed-dependencies',
      severity: 'error',
      comment: 'Intake may depend only on core, adapter-contract, and store.',
      from: { path: '^packages/intake/src/' },
      to: {
        path: '^packages/',
        pathNot: '^packages/(core|adapter-contract|store|intake)/',
      },
    },
    {
      name: 'presentation-only-client-contract',
      severity: 'error',
      comment: 'Presentation may depend only on client-contract.',
      from: { path: '^packages/presentation/src/' },
      to: {
        path: '^packages/',
        pathNot: '^packages/(client-contract|presentation)/',
      },
    },
    {
      name: 'client-contract-no-workspace-dependencies',
      severity: 'error',
      comment: 'Client contract must not depend on workspace packages, services, storage, or UI.',
      from: { path: '^packages/client-contract/src/' },
      to: { path: '^packages/', pathNot: '^packages/client-contract/' },
    },
    {
      name: 'local-client-allowed-dependencies',
      severity: 'error',
      comment:
        'Local client may compose client-contract, reading, comparison, store, adapters, and adapter-contract.',
      from: { path: '^packages/local-client/src/' },
      to: {
        path: '^packages/',
        pathNot:
          '^packages/(client-contract|reading|comparison|store|adapters|adapter-contract|local-client)/',
      },
    },
    {
      name: 'cli-allowed-dependencies',
      severity: 'error',
      comment: 'The CLI may depend only on client-contract, presentation, and local-client.',
      from: { path: '^apps/cli/src/' },
      to: {
        path: '^packages/',
        pathNot: '^packages/(client-contract|presentation|local-client)/',
      },
    },
    {
      name: 'cli-local-client-only-composition-root',
      severity: 'error',
      comment: 'The CLI may import local-client only from its composition root.',
      from: {
        path: '^apps/cli/src/',
        pathNot: '^apps/cli/src/(main|composition)\\.ts$',
      },
      to: { path: '^packages/local-client/' },
    },
    {
      name: 'backend-cli-allowed-dependencies',
      severity: 'error',
      comment:
        'The backend operator CLI may depend only on intake, store, adapters/brazil, adapter-contract, and core.',
      from: { path: '^apps/backend-cli/src/' },
      to: {
        path: '^packages/',
        pathNot: ['^packages/(intake|store|adapter-contract|core)/', '^packages/adapters/brazil/'],
      },
    },
    {
      name: 'backend-cli-composition-root-only',
      severity: 'error',
      comment: 'The backend CLI may import backend packages only from its composition root.',
      from: {
        path: '^apps/backend-cli/src/',
        pathNot: '^apps/backend-cli/src/(main|composition)\\.ts$',
      },
      to: { path: '^packages/' },
    },
    {
      name: 'cli-no-app-imports',
      severity: 'error',
      comment: 'The reader CLI must not import another application.',
      from: { path: '^apps/cli/src/' },
      to: { path: '^apps/', pathNot: '^apps/cli/' },
    },
    {
      name: 'backend-cli-no-app-imports',
      severity: 'error',
      comment: 'The backend CLI must not import another application.',
      from: { path: '^apps/backend-cli/src/' },
      to: { path: '^apps/', pathNot: '^apps/backend-cli/' },
    },
    {
      name: 'no-package-imports-app',
      severity: 'error',
      comment: 'Workspace packages must not import an application.',
      from: { path: '^packages/' },
      to: { path: '^apps/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(dist|dist-tests|coverage|/test/)' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['development', 'import', 'node', 'default'],
      extensions: ['.ts', '.js'],
    },
  },
};
