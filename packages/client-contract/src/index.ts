export interface ReadPointInTimeRequest {
  readonly selection: string;
  readonly provision?: string;
  readonly queryPosition: string;
}

export interface ViewAssumption {
  readonly ruleId: string;
  readonly adapterId: string;
  readonly adapterVersion: string;
  readonly description: string;
}

export type ViewContentBlock =
  | { readonly kind: 'heading'; readonly text: string }
  | { readonly kind: 'paragraph'; readonly text: string }
  | { readonly kind: 'quote'; readonly text: string }
  | { readonly kind: 'table'; readonly rows: ReadonlyArray<ReadonlyArray<string>> }
  | { readonly kind: 'note'; readonly text: string };

export interface ProvisionView {
  readonly renderedCitation: string;
  readonly localKind: string;
  readonly label: string;
  readonly state: 'in_force' | 'retired';
  readonly blocks: ReadonlyArray<ViewContentBlock>;
  readonly children: ReadonlyArray<ProvisionView>;
}

export interface ViewScope {
  readonly kind: 'whole-instrument' | 'provision-subtree' | 'provision-range';
  readonly renderedCitation: string;
}

export interface ViewSelection {
  readonly citationLabel: string;
  readonly renderedCitation: string;
  readonly rawSelection: string;
  readonly rawProvision: string | null;
  readonly scope: ViewScope;
}

export interface ViewQueryPosition {
  readonly input: string;
  readonly expandedBoundary: string;
  readonly assumptions: ReadonlyArray<ViewAssumption>;
}

export interface DerivedMarker {
  readonly kind: 'point-in-time-view';
  readonly nonAuthoritative: true;
}

export interface ViewStatus {
  readonly kind: 'in_force' | 'not_yet_commenced';
  readonly message: string | null;
}

export interface ViewCoverage {
  readonly status: 'no_gaps_declared';
}

export interface ViewProvenanceSummary {
  readonly officialSourceCount: number;
  readonly assumptionCount: number;
  readonly pinnedInputsRecorded: boolean;
}

export interface ViewAdapterProvenance {
  readonly adapterId: string;
  readonly adapterVersion: string;
  readonly ruleIds: ReadonlyArray<string>;
}

export interface ViewResolutionProvenance {
  readonly adapter: ViewAdapterProvenance;
  readonly officialSourceCount: number;
}

export interface ViewReference {
  readonly rawCitationText: string;
  readonly targetKind:
    | 'instrument'
    | 'provision'
    | 'provision-subtree'
    | 'provision-range'
    | 'inline-locality';
  readonly resolutionState:
    | 'resolved'
    | 'retired'
    | 'partially_resolved'
    | 'ambiguous'
    | 'unresolved';
  readonly versionQualifier: string | null;
  readonly timeQualifier: string | null;
  readonly unresolvedParts: ReadonlyArray<string>;
  readonly ambiguityNotes: ReadonlyArray<string>;
  readonly parseProvenance: ViewAdapterProvenance;
  readonly resolutionProvenance: ViewResolutionProvenance | null;
  readonly resolvedInstrumentId: string | null;
  readonly resolvedProvisionIds: ReadonlyArray<string>;
  readonly resolvedTextVersionId: string | null;
}

export interface ReadPointInTimeResult {
  readonly selection: ViewSelection;
  readonly references: ReadonlyArray<ViewReference>;
  readonly queryPosition: ViewQueryPosition;
  readonly derived: DerivedMarker;
  readonly status: ViewStatus;
  readonly coverage: ViewCoverage;
  readonly provenance: ViewProvenanceSummary;
  readonly provisions: ReadonlyArray<ProvisionView>;
}

export interface DifflawClient {
  readPointInTime(request: ReadPointInTimeRequest): Promise<ReadPointInTimeResult>;
}
