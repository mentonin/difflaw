import {
  createQueryPosition,
  createReference,
  RECORD_KINDS,
  type Assumption,
  type CalendarDate,
  type ContentBlock,
  type CoverageDeclaration,
  type LegalInstrument,
  type LegalTimeValue,
  type Provision,
  type Reference,
  type ReferenceInstrumentCitation,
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
  readonly provision?: string;
  readonly queryPosition: string;
}

export type ReadingScopeKind = 'whole-instrument' | 'provision-subtree' | 'provision-range';

export interface ReadingScope {
  readonly kind: ReadingScopeKind;
  readonly renderedCitation: string;
}

export interface PointInTimeSelection {
  readonly citationLabel: string;
  readonly renderedCitation: string;
  readonly rawSelection: string;
  readonly rawProvision: string | null;
  readonly scope: ReadingScope;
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
  readonly state: 'in_force' | 'retired';
  readonly blocks: ReadonlyArray<ContentBlock>;
  readonly children: ReadonlyArray<ReadingProvision>;
}

export interface PointInTimeReading {
  readonly selection: PointInTimeSelection;
  readonly references: ReadonlyArray<Reference>;
  readonly queryPosition: PointInTimeQueryPosition;
  readonly status: 'in_force' | 'not_yet_commenced';
  readonly statusMessage: string | null;
  readonly coverage: PointInTimeCoverage;
  readonly provenance: PointInTimeProvenanceSummary;
  readonly provisions: ReadonlyArray<ReadingProvision>;
}

interface InstrumentContext {
  readonly instrument: LegalInstrument;
  readonly adapter: LegalSystemAdapter;
}

interface TreeProvisionEntry {
  readonly node: Provision;
  readonly path: ReadonlyArray<CitationPathSegment>;
}

interface ResolvedProvisionNode {
  readonly node: Provision;
  readonly path: ReadonlyArray<CitationPathSegment>;
  readonly state: 'in_force' | 'retired';
}

interface ProvisionResolutionSuccess {
  readonly reference: Reference;
  readonly instrument: InstrumentContext;
  readonly nodes: ReadonlyArray<ResolvedProvisionNode>;
  readonly includedProvisionIds: ReadonlySet<string>;
  readonly scopeKind: Exclude<ReadingScopeKind, 'whole-instrument'>;
  readonly scopeRenderedCitation: string;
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

function segmentForProvision(provision: Provision): CitationPathSegment {
  return { localKind: provision.localKind, label: provision.label };
}

function collectEntries(
  provisions: ReadonlyArray<Provision>,
  prefix: ReadonlyArray<CitationPathSegment> = [],
): TreeProvisionEntry[] {
  const entries: TreeProvisionEntry[] = [];
  for (const provision of provisions) {
    const path = [...prefix, segmentForProvision(provision)];
    entries.push({ node: provision, path });
    entries.push(...collectEntries(provision.children, path));
  }
  return entries;
}

function collectSubtreeIds(provision: Provision, target: Set<string>): void {
  target.add(provision.id);
  for (const child of provision.children) {
    collectSubtreeIds(child, target);
  }
}

function normalizedSegment(adapter: LegalSystemAdapter, segment: CitationPathSegment): string {
  return adapter.normalizeProvisionLabel(segment.localKind, segment.label);
}

function segmentMatches(
  adapter: LegalSystemAdapter,
  left: CitationPathSegment,
  right: CitationPathSegment,
): boolean {
  return normalizedSegment(adapter, left) === normalizedSegment(adapter, right);
}

function qualifiersMatchPath(
  adapter: LegalSystemAdapter,
  qualifiers: ReadonlyArray<CitationPathSegment>,
  path: ReadonlyArray<CitationPathSegment>,
): boolean {
  return qualifiers.every((qualifier) =>
    path.some((segment) => segmentMatches(adapter, segment, qualifier)),
  );
}

function findProvisionCandidates(
  adapter: LegalSystemAdapter,
  version: TextVersion,
  path: ReadonlyArray<CitationPathSegment>,
  contextQualifiers: ReadonlyArray<CitationPathSegment>,
): TreeProvisionEntry[] {
  const matchingPath = path.filter((segment) => segment.localKind !== 'caput');
  if (matchingPath.length === 0) {
    return [];
  }
  const entries = collectEntries(version.provisions);
  return entries.filter((entry) => {
    if (matchingPath.length > entry.path.length) {
      return false;
    }
    const tail = entry.path.slice(entry.path.length - matchingPath.length);
    for (let index = 0; index < matchingPath.length; index += 1) {
      if (
        !segmentMatches(
          adapter,
          tail[index] as CitationPathSegment,
          matchingPath[index] as CitationPathSegment,
        )
      ) {
        return false;
      }
    }
    return qualifiersMatchPath(adapter, contextQualifiers, entry.path);
  });
}

function renderProvisionPath(
  adapter: LegalSystemAdapter,
  path: ReadonlyArray<CitationPathSegment>,
): string {
  return adapter.renderCitation({
    kind: 'provision',
    instrumentCitationLabel: null,
    provisionPath: path,
  });
}

function cessationEvidence(provision: Provision): TemporalAssertion | null {
  return (
    provision.temporalAssertions.find(
      (assertion) => assertion.role === 'cessation' && assertion.resolutionState === 'resolved',
    ) ?? null
  );
}

function cessationIsEffective(assertion: TemporalAssertion, at: CalendarDate): boolean {
  if (assertion.value.kind === 'date') {
    return compareCalendarDates(at, assertion.value) >= 0;
  }
  return true;
}

function buildResolvedReference(input: {
  readonly source: Reference;
  readonly instrument: LegalInstrument;
  readonly version: TextVersion;
  readonly provisionIds: ReadonlyArray<string>;
  readonly retired: boolean;
}): Reference {
  return createReference({
    rawCitationText: input.source.rawCitationText,
    target: input.source.target,
    contextQualifiers: input.source.contextQualifiers,
    versionQualifier: input.source.versionQualifier ?? (input.retired ? input.version.id : null),
    timeQualifier: input.source.timeQualifier,
    unresolvedParts: [],
    ambiguityNotes: [],
    resolutionState: input.retired ? 'retired' : 'resolved',
    parseProvenance: input.source.parseProvenance,
    resolutionProvenance: input.version.provenance,
    resolvedInstrumentId: input.instrument.id,
    resolvedProvisionIds: input.provisionIds as Reference['resolvedProvisionIds'],
    resolvedTextVersionId: input.version.id,
  });
}

function buildInstrumentReference(input: {
  readonly source: Reference;
  readonly instrument: LegalInstrument;
}): Reference {
  return createReference({
    rawCitationText: input.source.rawCitationText,
    target: input.source.target,
    contextQualifiers: input.source.contextQualifiers,
    versionQualifier: input.source.versionQualifier,
    timeQualifier: input.source.timeQualifier,
    unresolvedParts: [],
    ambiguityNotes: [],
    resolutionState: 'resolved',
    parseProvenance: input.source.parseProvenance,
    resolutionProvenance: input.instrument.provenance,
    resolvedInstrumentId: input.instrument.id,
    resolvedProvisionIds: [],
    resolvedTextVersionId: null,
  });
}

function assertSyntacticallyResolved(reference: Reference, label: string, raw: string): void {
  if (reference.ambiguityNotes.length > 0 || reference.resolutionState === 'ambiguous') {
    throw new Error(
      `Ambiguous ${label} "${raw}": ${reference.ambiguityNotes.join('; ') || 'multiple interpretations'}`,
    );
  }
  if (reference.unresolvedParts.length > 0) {
    throw new Error(`Unresolved ${label} "${raw}": ${reference.unresolvedParts.join('; ')}`);
  }
}

function matchInstrument(
  adapter: LegalSystemAdapter,
  contexts: ReadonlyArray<InstrumentContext>,
  citation: ReferenceInstrumentCitation | null,
  raw: string,
): InstrumentContext {
  if (!citation) {
    throw new Error(`Unresolved selection "${raw}": no Legal instrument citation was parsed`);
  }
  const matches = contexts.filter((context) =>
    adapter.matchesInstrumentCitation(citation, context.instrument),
  );
  if (matches.length === 0) {
    throw new Error(`No ingested Legal instrument matches selection: ${raw}`);
  }
  if (matches.length > 1) {
    throw new Error(
      `Selection matches more than one Legal instrument: ${raw} (candidates: ${matches
        .map((match) => match.instrument.citationLabel)
        .join(', ')})`,
    );
  }
  return matches[0] as InstrumentContext;
}

function getTextVersions(records: RecordReader, instrument: LegalInstrument): TextVersion[] {
  const versions = records
    .listByKind(RECORD_KINDS.textVersion)
    .map((record) => record.payload as TextVersion)
    .filter((version) => version.legalInstrumentId === instrument.id);
  if (versions.length === 0) {
    throw new Error(`No Text version is recorded for ${instrument.citationLabel}`);
  }
  return versions;
}

function resolvedCommencement(version: TextVersion): TemporalAssertion {
  const assertion = version.temporalAssertions.find(
    (candidate) => candidate.role === 'commencement' && candidate.resolutionState === 'resolved',
  );
  if (!assertion) {
    throw new Error('Text version has no resolved Commencement assertion');
  }
  if (assertion.value.kind !== 'date') {
    throw new Error('This slice requires a date-only resolved Commencement assertion');
  }
  return assertion;
}

function selectTextVersionAt(
  versions: ReadonlyArray<TextVersion>,
  queryDate: ReturnType<typeof parseIsoDateOnly>,
): { readonly version: TextVersion; readonly inForce: boolean } {
  const dated = versions.map((version) => {
    const assertion = resolvedCommencement(version);
    return { version, commencement: assertion.value as Extract<LegalTimeValue, { kind: 'date' }> };
  });
  const commenced = dated.filter(
    (entry) => compareCalendarDates(queryDate, entry.commencement) >= 0,
  );
  if (commenced.length === 0) {
    const earliest = [...dated].sort((left, right) =>
      compareCalendarDates(left.commencement, right.commencement),
    )[0] as (typeof dated)[number];
    return { version: earliest.version, inForce: false };
  }
  const latest = [...commenced].sort((left, right) =>
    compareCalendarDates(right.commencement, left.commencement),
  )[0] as (typeof dated)[number];
  return { version: latest.version, inForce: true };
}

function resolveProvisionReference(options: {
  readonly adapter: LegalSystemAdapter;
  readonly instrumentContext: InstrumentContext;
  readonly versions: ReadonlyArray<TextVersion>;
  readonly selectedVersion: TextVersion;
  readonly queryDate: CalendarDate;
  readonly reference: Reference;
  readonly raw: string;
  readonly roleLabel: string;
}): ProvisionResolutionSuccess {
  const { adapter, instrumentContext, versions, reference, raw, roleLabel } = options;
  const target = reference.target;
  if (target.kind === 'instrument') {
    throw new Error(`Unresolved ${roleLabel} "${raw}": expected a Provision reference`);
  }
  const instrument = instrumentContext.instrument;
  const effectiveDate =
    reference.timeQualifier?.kind === 'date' ? reference.timeQualifier : options.queryDate;

  if (target.kind === 'provision' || target.kind === 'provision-subtree') {
    const candidates = findProvisionCandidates(
      adapter,
      options.selectedVersion,
      target.path,
      reference.contextQualifiers,
    );
    if (candidates.length > 1) {
      throw new Error(
        `Ambiguous ${roleLabel} "${raw}": matches ${candidates.length} Provisions: ${candidates
          .map((candidate) => renderProvisionPath(adapter, candidate.path))
          .join(', ')}`,
      );
    }
    if (candidates.length === 1) {
      const candidate = candidates[0] as TreeProvisionEntry;
      const included = new Set<string>();
      collectSubtreeIds(candidate.node, included);
      const cessation = cessationEvidence(candidate.node);
      const isRetired = cessation !== null && cessationIsEffective(cessation, effectiveDate);
      const resolved = buildResolvedReference({
        source: reference,
        instrument,
        version: options.selectedVersion,
        provisionIds: [candidate.node.id],
        retired: isRetired,
      });
      return {
        reference: resolved,
        instrument: instrumentContext,
        nodes: [
          {
            node: candidate.node,
            path: candidate.path,
            state: isRetired ? 'retired' : 'in_force',
          },
        ],
        includedProvisionIds: included,
        scopeKind: 'provision-subtree',
        scopeRenderedCitation: renderProvisionPath(adapter, candidate.path),
      };
    }

    const retiredCandidates: Array<{
      readonly version: TextVersion;
      readonly entry: TreeProvisionEntry;
      readonly cessation: TemporalAssertion;
    }> = [];
    for (const version of versions) {
      if (reference.versionQualifier && version.id !== reference.versionQualifier) {
        continue;
      }
      if (
        compareCalendarDates(effectiveDate, resolvedCommencement(version).value as CalendarDate) < 0
      ) {
        continue;
      }
      for (const entry of findProvisionCandidates(
        adapter,
        version,
        target.path,
        reference.contextQualifiers,
      )) {
        const cessation = cessationEvidence(entry.node);
        if (cessation && cessationIsEffective(cessation, effectiveDate)) {
          retiredCandidates.push({ version, entry, cessation });
        }
      }
    }
    if (retiredCandidates.length > 1) {
      throw new Error(
        `Ambiguous ${roleLabel} "${raw}": matches ${retiredCandidates.length} retired Provisions: ${retiredCandidates
          .map((candidate) => renderProvisionPath(adapter, candidate.entry.path))
          .join(', ')}`,
      );
    }
    if (retiredCandidates.length === 1) {
      const retired = retiredCandidates[0] as (typeof retiredCandidates)[number];
      const included = new Set<string>();
      collectSubtreeIds(retired.entry.node, included);
      const resolved = buildResolvedReference({
        source: reference,
        instrument,
        version: retired.version,
        provisionIds: [retired.entry.node.id],
        retired: true,
      });
      return {
        reference: resolved,
        instrument: instrumentContext,
        nodes: [{ node: retired.entry.node, path: retired.entry.path, state: 'retired' }],
        includedProvisionIds: included,
        scopeKind: 'provision-subtree',
        scopeRenderedCitation: renderProvisionPath(adapter, retired.entry.path),
      };
    }

    throw new Error(
      `Unresolved ${roleLabel} "${raw}": no Provision matches ${target.path
        .map((segment) => `${segment.localKind}:${segment.label}`)
        .join(
          ', ',
        )}${reference.contextQualifiers.length > 0 ? ` with context ${reference.contextQualifiers.map((q) => q.label).join(', ')}` : ''}`,
    );
  }

  if (target.kind === 'provision-range') {
    interface GroupCandidate {
      readonly nodes: ReadonlyArray<Provision>;
      readonly parentPath: ReadonlyArray<CitationPathSegment>;
    }
    const groups: GroupCandidate[] = [];
    if (target.parentPath.length > 0) {
      const parentEntries = findProvisionCandidates(
        adapter,
        options.selectedVersion,
        target.parentPath,
        reference.contextQualifiers,
      );
      if (parentEntries.length > 1) {
        throw new Error(
          `Ambiguous ${roleLabel} "${raw}": parent path matches ${parentEntries.length} Provisions`,
        );
      }
      if (parentEntries.length === 0) {
        throw new Error(`Unresolved ${roleLabel} "${raw}": parent Provision path was not found`);
      }
      const parent = parentEntries[0] as TreeProvisionEntry;
      groups.push({ nodes: parent.node.children, parentPath: parent.path });
    } else {
      groups.push({ nodes: options.selectedVersion.provisions, parentPath: [] });
      for (const entry of collectEntries(options.selectedVersion.provisions)) {
        if (entry.node.children.length > 0) {
          groups.push({ nodes: entry.node.children, parentPath: entry.path });
        }
      }
    }

    const matches: Array<{
      readonly slice: ReadonlyArray<TreeProvisionEntry>;
      readonly parentPath: ReadonlyArray<CitationPathSegment>;
    }> = [];
    for (const group of groups) {
      if (
        reference.contextQualifiers.length > 0 &&
        !qualifiersMatchPath(adapter, reference.contextQualifiers, group.parentPath)
      ) {
        continue;
      }
      const endpointCandidates = group.nodes
        .map((node, index) => ({ node, index }))
        .filter((candidate) => candidate.node.localKind === target.endpointLocalKind);
      const startWant = adapter.normalizeProvisionLabel(
        target.endpointLocalKind,
        target.startLabel,
      );
      const endWant = adapter.normalizeProvisionLabel(target.endpointLocalKind, target.endLabel);
      const startMatches = endpointCandidates.filter(
        (candidate) =>
          adapter.normalizeProvisionLabel(candidate.node.localKind, candidate.node.label) ===
          startWant,
      );
      const endMatches = endpointCandidates.filter(
        (candidate) =>
          adapter.normalizeProvisionLabel(candidate.node.localKind, candidate.node.label) ===
          endWant,
      );
      if (startMatches.length !== 1 || endMatches.length !== 1) {
        continue;
      }
      const start = startMatches[0] as (typeof startMatches)[number];
      const end = endMatches[0] as (typeof endMatches)[number];
      if (start.index > end.index) {
        continue;
      }
      const slice = endpointCandidates
        .filter((candidate) => candidate.index >= start.index && candidate.index <= end.index)
        .map((candidate) => ({
          node: candidate.node,
          path: [...group.parentPath, segmentForProvision(candidate.node)],
        }));
      matches.push({ slice, parentPath: group.parentPath });
    }

    if (matches.length > 1) {
      throw new Error(
        `Ambiguous ${roleLabel} "${raw}": range matches ${matches.length} Provision sibling groups`,
      );
    }
    if (matches.length === 0) {
      throw new Error(
        `Unresolved ${roleLabel} "${raw}": no same-parent ${target.endpointLocalKind} siblings match ${target.startLabel} to ${target.endLabel}`,
      );
    }
    const match = matches[0] as (typeof matches)[number];
    const included = new Set<string>();
    for (const entry of match.slice) {
      collectSubtreeIds(entry.node, included);
    }
    const resolved = buildResolvedReference({
      source: reference,
      instrument,
      version: options.selectedVersion,
      provisionIds: match.slice.map((entry) => entry.node.id),
      retired: false,
    });
    const scopeRenderedCitation = adapter.renderCitation({
      kind: 'provision-range',
      instrumentCitationLabel: null,
      parentPath: match.parentPath,
      endpointLocalKind: target.endpointLocalKind,
      startLabel: target.startLabel,
      endLabel: target.endLabel,
    });
    return {
      reference: resolved,
      instrument: instrumentContext,
      nodes: match.slice.map((entry) => ({
        node: entry.node,
        path: entry.path,
        state: 'in_force' as const,
      })),
      includedProvisionIds: included,
      scopeKind: 'provision-range',
      scopeRenderedCitation,
    };
  }

  throw new Error(`Unresolved ${roleLabel} "${raw}": unsupported Reference target kind`);
}

interface SelectionResolution {
  readonly instrumentContext: InstrumentContext;
  readonly adapter: LegalSystemAdapter;
  readonly selectedVersion: TextVersion;
  readonly inForce: boolean;
  readonly scopeKind: ReadingScopeKind;
  readonly scopeRenderedCitation: string;
  readonly nodes: ReadonlyArray<ResolvedProvisionNode>;
  readonly references: ReadonlyArray<Reference>;
}

function resolveWithAdapter(options: {
  readonly adapter: LegalSystemAdapter;
  readonly contexts: ReadonlyArray<InstrumentContext>;
  readonly records: RecordReader;
  readonly request: PointInTimeReadRequest;
  readonly queryDate: ReturnType<typeof parseIsoDateOnly>;
}): SelectionResolution {
  const { adapter, contexts, records, request, queryDate } = options;
  const parsedSelection = adapter.parseCitation(request.selection);
  if (parsedSelection.errors.length > 0 && parsedSelection.references.length === 0) {
    throw new Error(
      `Unresolved selection "${request.selection}": ${parsedSelection.errors.join('; ')}`,
    );
  }
  if (parsedSelection.references.length === 0) {
    throw new Error(`No ingested Legal instrument matches selection: ${request.selection}`);
  }
  if (parsedSelection.references.length > 1) {
    throw new Error(`Ambiguous selection "${request.selection}": citation names multiple targets`);
  }
  const selectionReference = parsedSelection.references[0] as Reference;
  assertSyntacticallyResolved(selectionReference, 'selection', request.selection);

  if (selectionReference.target.kind === 'instrument') {
    const instrumentContext = matchInstrument(
      adapter,
      contexts,
      selectionReference.target.instrument,
      request.selection,
    );
    const versions = getTextVersions(records, instrumentContext.instrument);
    const selected = selectTextVersionAt(versions, queryDate);
    let provisionResolution: ProvisionResolutionSuccess | null = null;
    const instrumentReference = buildInstrumentReference({
      source: selectionReference,
      instrument: instrumentContext.instrument,
    });

    if (request.provision !== undefined) {
      provisionResolution = resolveProvisionOption({
        adapter,
        instrumentContext,
        versions,
        selectedVersion: selected.version,
        provisionText: request.provision,
        queryDate,
      });
    }

    if (provisionResolution) {
      return {
        instrumentContext,
        adapter,
        selectedVersion: selected.version,
        inForce: selected.inForce,
        scopeKind: provisionResolution.scopeKind,
        scopeRenderedCitation: provisionResolution.scopeRenderedCitation,
        nodes: provisionResolution.nodes,
        references: [instrumentReference, provisionResolution.reference],
      };
    }

    return {
      instrumentContext,
      adapter,
      selectedVersion: selected.version,
      inForce: selected.inForce,
      scopeKind: 'whole-instrument',
      scopeRenderedCitation: adapter.renderCitation({
        kind: 'instrument',
        instrumentCitationLabel: instrumentContext.instrument.citationLabel,
      }),
      nodes: selected.version.provisions.map((provision) => ({
        node: provision,
        path: [segmentForProvision(provision)],
        state: 'in_force' as const,
      })),
      references: [instrumentReference],
    };
  }

  if (
    selectionReference.target.kind === 'provision' ||
    selectionReference.target.kind === 'provision-subtree' ||
    selectionReference.target.kind === 'provision-range'
  ) {
    if (!selectionReference.target.instrument) {
      throw new Error(
        `Unresolved selection "${request.selection}": Provision citation requires an instrument context`,
      );
    }
    const instrumentContext = matchInstrument(
      adapter,
      contexts,
      selectionReference.target.instrument,
      request.selection,
    );
    const versions = getTextVersions(records, instrumentContext.instrument);
    const selected = selectTextVersionAt(versions, queryDate);
    const resolution = resolveProvisionReference({
      adapter,
      instrumentContext,
      versions,
      selectedVersion: selected.version,
      queryDate,
      reference: selectionReference,
      raw: request.selection,
      roleLabel: 'selection',
    });
    let finalResolution = resolution;
    const references = [resolution.reference];
    if (request.provision !== undefined) {
      const narrow = resolveProvisionOption({
        adapter,
        instrumentContext,
        versions,
        selectedVersion: selected.version,
        provisionText: request.provision,
        queryDate,
      });
      const subset = [...narrow.includedProvisionIds].every((id) =>
        resolution.includedProvisionIds.has(id),
      );
      if (!subset) {
        throw new Error(
          `Unresolved provision selection "${request.provision}": outside selected Provision scope`,
        );
      }
      finalResolution = narrow;
      references.push(narrow.reference);
    }
    return {
      instrumentContext,
      adapter,
      selectedVersion: selected.version,
      inForce: selected.inForce,
      scopeKind: finalResolution.scopeKind,
      scopeRenderedCitation: finalResolution.scopeRenderedCitation,
      nodes: finalResolution.nodes,
      references,
    };
  }

  throw new Error(`Unresolved selection "${request.selection}": unsupported Reference target`);
}

function resolveProvisionOption(options: {
  readonly adapter: LegalSystemAdapter;
  readonly instrumentContext: InstrumentContext;
  readonly versions: ReadonlyArray<TextVersion>;
  readonly selectedVersion: TextVersion;
  readonly provisionText: string;
  readonly queryDate: ReturnType<typeof parseIsoDateOnly>;
}): ProvisionResolutionSuccess {
  const { adapter, instrumentContext, versions, selectedVersion, provisionText } = options;
  const parsed = adapter.parseCitation(provisionText);
  if (parsed.errors.length > 0 && parsed.references.length === 0) {
    throw new Error(
      `Unresolved provision selection "${provisionText}": ${parsed.errors.join('; ')}`,
    );
  }
  if (parsed.references.length !== 1) {
    throw new Error(
      `Unresolved provision selection "${provisionText}": expected a single Provision reference`,
    );
  }
  const reference = parsed.references[0] as Reference;
  assertSyntacticallyResolved(reference, 'provision selection', provisionText);
  if (reference.target.kind === 'instrument') {
    throw new Error(
      `Unresolved provision selection "${provisionText}": expected a Provision reference`,
    );
  }
  if (reference.target.instrument) {
    if (
      !adapter.matchesInstrumentCitation(reference.target.instrument, instrumentContext.instrument)
    ) {
      throw new Error(
        `Unresolved provision selection "${provisionText}": instrument context conflicts with selected instrument ${instrumentContext.instrument.citationLabel}`,
      );
    }
  }
  return resolveProvisionReference({
    adapter,
    instrumentContext,
    versions,
    selectedVersion,
    queryDate: options.queryDate,
    reference,
    raw: provisionText,
    roleLabel: 'provision selection',
  });
}

export function createPointInTimeReader(options: {
  readonly records: RecordReader;
  readonly adapters: AdapterRegistry;
}): { readPointInTime(request: PointInTimeReadRequest): PointInTimeReading } {
  const { records, adapters } = options;

  function coverageFor(instrument: LegalInstrument): {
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
    adapter: LegalSystemAdapter,
    provision: Provision,
    instrumentCitationLabel: string,
    path: ReadonlyArray<CitationPathSegment>,
    state: 'in_force' | 'retired',
  ): ReadingProvision {
    return {
      citation: adapter.renderCitation({
        kind: 'provision',
        instrumentCitationLabel,
        provisionPath: path,
      }),
      localKind: provision.localKind,
      label: provision.label,
      state,
      blocks: provision.blocks,
      children: provision.children.map((child) =>
        renderProvision(
          adapter,
          child,
          instrumentCitationLabel,
          [...path, segmentForProvision(child)],
          state,
        ),
      ),
    };
  }

  return {
    readPointInTime(request: PointInTimeReadRequest): PointInTimeReading {
      const instrumentContexts: InstrumentContext[] = [];
      for (const record of records.listByKind(RECORD_KINDS.legalInstrument)) {
        const instrument = record.payload as LegalInstrument;
        const adapter = adapters.getAdapter(instrument.provenance.adapter.adapterId);
        if (
          !adapter ||
          adapter.manifest.adapterVersion !== instrument.provenance.adapter.adapterVersion
        ) {
          continue;
        }
        instrumentContexts.push({ instrument, adapter });
      }
      if (instrumentContexts.length === 0) {
        throw new Error(`No ingested Legal instrument matches selection: ${request.selection}`);
      }

      const queryDate = parseIsoDateOnly(request.queryPosition);
      const queryPosition = createQueryPosition({ legalTime: queryDate });

      const adapterGroups = new Map<
        string,
        { readonly adapter: LegalSystemAdapter; readonly contexts: InstrumentContext[] }
      >();
      for (const context of instrumentContexts) {
        const key = `${context.adapter.manifest.adapterId}@${context.adapter.manifest.adapterVersion}`;
        const existing = adapterGroups.get(key);
        if (existing) {
          existing.contexts.push(context);
        } else {
          adapterGroups.set(key, { adapter: context.adapter, contexts: [context] });
        }
      }

      const errors: string[] = [];
      let resolved: SelectionResolution | null = null;
      for (const group of adapterGroups.values()) {
        try {
          resolved = resolveWithAdapter({
            adapter: group.adapter,
            contexts: group.contexts,
            records,
            request,
            queryDate,
          });
          break;
        } catch (error) {
          errors.push(error instanceof Error ? error.message : String(error));
        }
      }
      if (!resolved) {
        throw new Error(
          errors[0] ?? `No ingested Legal instrument matches selection: ${request.selection}`,
        );
      }

      const { instrumentContext, adapter, selectedVersion, inForce, scopeKind } = resolved;
      const instrument = instrumentContext.instrument;
      const expanded = adapter.expandQueryPosition(queryPosition);
      const status = inForce ? 'in_force' : 'not_yet_commenced';
      const statusMessage = inForce
        ? null
        : 'not yet commenced; no text in force at this Query position';
      const { coverage, provenanceSources } = coverageFor(instrument);
      const sourceIds = new Set(
        [...selectedVersion.provenance.officialSources, ...provenanceSources].map(
          (source) => source.id,
        ),
      );
      const instrumentRendered = adapter.renderCitation({
        kind: 'instrument',
        instrumentCitationLabel: instrument.citationLabel,
      });

      let provisions: ReadingProvision[] = [];
      if (inForce) {
        if (scopeKind === 'whole-instrument') {
          provisions = selectedVersion.provisions.map((provision) =>
            renderProvision(
              adapter,
              provision,
              instrument.citationLabel,
              [segmentForProvision(provision)],
              'in_force',
            ),
          );
        } else {
          provisions = resolved.nodes.map((entry) =>
            renderProvision(adapter, entry.node, instrument.citationLabel, entry.path, entry.state),
          );
        }
      }

      return {
        selection: {
          citationLabel: instrument.citationLabel,
          renderedCitation: instrumentRendered,
          rawSelection: request.selection,
          rawProvision: request.provision ?? null,
          scope: {
            kind: scopeKind,
            renderedCitation: resolved.scopeRenderedCitation,
          },
        },
        references: resolved.references,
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
            selectedVersion.provenance.officialSources.length > 0 &&
            selectedVersion.provenance.captures.length > 0 &&
            selectedVersion.provenance.adapter.ruleIds.length > 0,
        },
        provisions,
      };
    },
  };
}
