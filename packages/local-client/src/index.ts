import { createBrazilAdapter } from '@difflaw/adapter-brazil';
import { createAdapterRegistry } from '@difflaw/adapter-contract';
import type {
  DifflawClient,
  ProvisionView,
  ReadPointInTimeRequest,
  ReadPointInTimeResult,
  ViewReference,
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
    state: provision.state,
    blocks: provision.blocks,
    children: provision.children.map(mapProvision),
  };
}

type ReadingReference = PointInTimeReading['references'][number];

function describeReferenceTime(value: ReadingReference['timeQualifier']): string | null {
  if (!value) {
    return null;
  }
  if (value.kind === 'instant') {
    return value.iso;
  }
  if (value.kind === 'date') {
    return `${String(value.year).padStart(4, '0')}-${String(value.month).padStart(2, '0')}-${String(value.day).padStart(2, '0')}`;
  }
  return value.kind;
}

function mapReference(reference: ReadingReference): ViewReference {
  return {
    rawCitationText: reference.rawCitationText,
    targetKind: reference.target.kind,
    resolutionState: reference.resolutionState,
    versionQualifier: reference.versionQualifier,
    timeQualifier: describeReferenceTime(reference.timeQualifier),
    unresolvedParts: reference.unresolvedParts,
    ambiguityNotes: reference.ambiguityNotes,
    parseProvenance: reference.parseProvenance,
    resolutionProvenance: reference.resolutionProvenance
      ? {
          adapter: reference.resolutionProvenance.adapter,
          officialSourceCount: reference.resolutionProvenance.officialSources.length,
        }
      : null,
    resolvedInstrumentId: reference.resolvedInstrumentId,
    resolvedProvisionIds: reference.resolvedProvisionIds,
    resolvedTextVersionId: reference.resolvedTextVersionId,
  };
}

function mapReading(reading: PointInTimeReading): ReadPointInTimeResult {
  return {
    selection: reading.selection,
    references: reading.references.map(mapReference),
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
