export interface ReadPointInTimeRequest {
  readonly selection: string;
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
  readonly blocks: ReadonlyArray<ViewContentBlock>;
  readonly children: ReadonlyArray<ProvisionView>;
}

export interface ViewSelection {
  readonly citationLabel: string;
  readonly renderedCitation: string;
  readonly scope: 'whole-instrument';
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

export interface ReadPointInTimeResult {
  readonly selection: ViewSelection;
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
