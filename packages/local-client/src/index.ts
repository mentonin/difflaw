import { createBrazilAdapter } from '@difflaw/adapter-brazil';
import { createAdapterRegistry } from '@difflaw/adapter-contract';
import type {
  DifflawClient,
  ProvisionView,
  ReadPointInTimeRequest,
  ReadPointInTimeResult,
} from '@difflaw/client-contract';
import {
  createPointInTimeReader,
  type PointInTimeReading,
  type ReadingProvision,
} from '@difflaw/reading';
import { openLocalStore, resolveDataDir } from '@difflaw/store';

export interface LocalDifflawClient extends DifflawClient {
  close(): void;
}

function mapProvision(provision: ReadingProvision): ProvisionView {
  return {
    renderedCitation: provision.citation,
    localKind: provision.localKind,
    label: provision.label,
    blocks: provision.blocks,
    children: provision.children.map(mapProvision),
  };
}

function mapReading(reading: PointInTimeReading): ReadPointInTimeResult {
  return {
    selection: reading.selection,
    queryPosition: reading.queryPosition,
    derived: { kind: 'point-in-time-view', nonAuthoritative: true },
    status: { kind: reading.status, message: reading.statusMessage },
    coverage: reading.coverage,
    provenance: reading.provenance,
    provisions: reading.provisions.map(mapProvision),
  };
}

export function createLocalClient(options?: {
  readonly dataDir?: string;
  readonly env?: NodeJS.ProcessEnv;
}): LocalDifflawClient {
  const dataDir = options?.dataDir ?? resolveDataDir(options?.env ?? process.env);
  const store = openLocalStore(dataDir);
  const adapters = createAdapterRegistry([createBrazilAdapter()]);
  const reader = createPointInTimeReader({ records: store, adapters });

  return {
    async readPointInTime(request: ReadPointInTimeRequest): Promise<ReadPointInTimeResult> {
      return mapReading(reader.readPointInTime(request));
    },
    close(): void {
      store.close();
    },
  };
}
