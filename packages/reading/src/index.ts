import {
  createQueryPosition,
  RECORD_KINDS,
  type Assumption,
  type ContentBlock,
  type CoverageDeclaration,
  type LegalInstrument,
  type LegalTimeValue,
  type TemporalAssertion,
  type TextVersion,
} from '@difflaw/core';
import {
  compareCalendarDates,
  formatCalendarDate,
  parseIsoDateOnly,
  type AdapterRegistry,
  type CitationPathSegment,
  type LegalSystemAdapter,
} from '@difflaw/adapter-contract';

export interface RecordEnvelope {
  readonly id: string;
  readonly kind: string;
  readonly schemaVersion: number;
  readonly payload: unknown;
  readonly contentHash: string;
  readonly recordedAt: string;
}

export interface RecordReader {
  listByKind(kind: string): ReadonlyArray<RecordEnvelope>;
}

export interface PointInTimeReadRequest {
  readonly selection: string;
  readonly queryPosition: string;
}

export interface PointInTimeSelection {
  readonly citationLabel: string;
  readonly renderedCitation: string;
  readonly scope: 'whole-instrument';
}

export interface PointInTimeQueryPosition {
  readonly input: string;
  readonly expandedBoundary: string;
  readonly assumptions: ReadonlyArray<Assumption>;
}

export interface PointInTimeCoverage {
  readonly status: 'no_gaps_declared';
}

export interface PointInTimeProvenanceSummary {
  readonly officialSourceCount: number;
  readonly assumptionCount: number;
  readonly pinnedInputsRecorded: boolean;
}

export interface ReadingProvision {
  readonly citation: string;
  readonly localKind: string;
  readonly label: string;
  readonly blocks: ReadonlyArray<ContentBlock>;
  readonly children: ReadonlyArray<ReadingProvision>;
}

export interface PointInTimeReading {
  readonly selection: PointInTimeSelection;
  readonly queryPosition: PointInTimeQueryPosition;
  readonly status: 'in_force' | 'not_yet_commenced';
  readonly statusMessage: string | null;
  readonly coverage: PointInTimeCoverage;
  readonly provenance: PointInTimeProvenanceSummary;
  readonly provisions: ReadonlyArray<ReadingProvision>;
}

function describeLegalTime(value: LegalTimeValue): string {
  if (value.kind === 'instant') {
    return value.iso;
  }
  if (value.kind === 'date') {
    return formatCalendarDate(value);
  }
  return value.kind;
}

function selectInstrument(
  records: RecordReader,
  registry: AdapterRegistry,
  selection: string,
): { instrument: LegalInstrument; adapter: LegalSystemAdapter } {
  const matches: Array<{ instrument: LegalInstrument; adapter: LegalSystemAdapter }> = [];
  for (const record of records.listByKind(RECORD_KINDS.legalInstrument)) {
    const instrument = record.payload as LegalInstrument;
    const adapter = registry.getAdapter(instrument.provenance.adapter.adapterId);
    if (
      !adapter ||
      adapter.manifest.adapterVersion !== instrument.provenance.adapter.adapterVersion
    ) {
      continue;
    }
    const rendered = adapter.renderCitation({
      kind: 'instrument',
      instrumentCitationLabel: instrument.citationLabel,
    });
    if (selection === instrument.citationLabel || selection === rendered) {
      matches.push({ instrument, adapter });
    }
  }
  if (matches.length === 0) {
    throw new Error(`No ingested Legal instrument matches selection: ${selection}`);
  }
  if (matches.length > 1) {
    throw new Error(`Selection matches more than one Legal instrument: ${selection}`);
  }
  return matches[0] as { instrument: LegalInstrument; adapter: LegalSystemAdapter };
}

function findTextVersion(records: RecordReader, instrument: LegalInstrument): TextVersion {
  const versions = records
    .listByKind(RECORD_KINDS.textVersion)
    .map((record) => record.payload as TextVersion)
    .filter((version) => version.legalInstrumentId === instrument.id);
  if (versions.length !== 1) {
    throw new Error(
      versions.length === 0
        ? `No Text version is recorded for ${instrument.citationLabel}`
        : `Multiple Text versions are recorded for ${instrument.citationLabel}; this slice reads a single Text version`,
    );
  }
  return versions[0] as TextVersion;
}

function coverageFor(
  records: RecordReader,
  instrument: LegalInstrument,
): {
  coverage: PointInTimeCoverage;
  provenanceSources: LegalInstrument['provenance']['officialSources'];
} {
  const declaration = records
    .listByKind(RECORD_KINDS.coverageDeclaration)
    .map((record) => record.payload as CoverageDeclaration)
    .find((candidate) => candidate.legalInstrumentIds.includes(instrument.id));
  if (!declaration) {
    throw new Error(`No Coverage declaration is recorded for ${instrument.citationLabel}`);
  }
  if (declaration.declaredGaps.length > 0) {
    throw new Error('Declared Coverage gaps are not supported in this slice');
  }
  return {
    coverage: { status: 'no_gaps_declared' },
    provenanceSources: declaration.provenance.officialSources,
  };
}

function renderProvision(
  provisional: TextVersion['provisions'][number],
  instrumentCitationLabel: string,
  adapter: LegalSystemAdapter,
  pathPrefix: ReadonlyArray<CitationPathSegment>,
): ReadingProvision {
  const path = [...pathPrefix, { localKind: provisional.localKind, label: provisional.label }];
  return {
    citation: adapter.renderCitation({
      kind: 'provision',
      instrumentCitationLabel,
      provisionPath: path,
    }),
    localKind: provisional.localKind,
    label: provisional.label,
    blocks: provisional.blocks,
    children: provisional.children.map((child) =>
      renderProvision(child, instrumentCitationLabel, adapter, path),
    ),
  };
}

function commencementAssertion(version: TextVersion): TemporalAssertion {
  const assertion = version.temporalAssertions.find(
    (candidate) => candidate.role === 'commencement' && candidate.resolutionState === 'resolved',
  );
  if (!assertion) {
    throw new Error('Text version has no resolved Commencement assertion');
  }
  return assertion;
}

export function createPointInTimeReader(options: {
  readonly records: RecordReader;
  readonly adapters: AdapterRegistry;
}): { readPointInTime(request: PointInTimeReadRequest): PointInTimeReading } {
  const { records, adapters } = options;

  return {
    readPointInTime(request: PointInTimeReadRequest): PointInTimeReading {
      const { instrument, adapter } = selectInstrument(records, adapters, request.selection);
      const textVersion = findTextVersion(records, instrument);
      const queryDate = parseIsoDateOnly(request.queryPosition);
      const queryPosition = createQueryPosition({ legalTime: queryDate });
      const expanded = adapter.expandQueryPosition(queryPosition);

      const commencement = commencementAssertion(textVersion);
      if (commencement.value.kind !== 'date') {
        throw new Error('This slice requires a date-only resolved Commencement assertion');
      }
      const inForce = compareCalendarDates(queryDate, commencement.value) >= 0;
      const status = inForce ? 'in_force' : 'not_yet_commenced';
      const statusMessage = inForce
        ? null
        : 'not yet commenced; no text in force at this Query position';

      const { coverage, provenanceSources } = coverageFor(records, instrument);
      const sourceIds = new Set(
        [...textVersion.provenance.officialSources, ...provenanceSources].map(
          (source) => source.id,
        ),
      );
      const provisions = inForce
        ? textVersion.provisions.map((provision) =>
            renderProvision(provision, instrument.citationLabel, adapter, []),
          )
        : [];

      return {
        selection: {
          citationLabel: instrument.citationLabel,
          renderedCitation: adapter.renderCitation({
            kind: 'instrument',
            instrumentCitationLabel: instrument.citationLabel,
          }),
          scope: 'whole-instrument',
        },
        queryPosition: {
          input: request.queryPosition,
          expandedBoundary: describeLegalTime(expanded.expanded.legalTime),
          assumptions: expanded.assumptions,
        },
        status,
        statusMessage,
        coverage,
        provenance: {
          officialSourceCount: sourceIds.size,
          assumptionCount: expanded.assumptions.length,
          pinnedInputsRecorded:
            textVersion.provenance.officialSources.length > 0 &&
            textVersion.provenance.captures.length > 0 &&
            textVersion.provenance.adapter.ruleIds.length > 0,
        },
        provisions,
      };
    },
  };
}
