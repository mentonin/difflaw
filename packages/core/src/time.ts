import { deepFreeze, requireNonEmptyString } from './immutability.js';
import type { Provenance } from './provenance.js';

export interface CalendarDate {
  readonly kind: 'date';
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

export interface PartialDate {
  readonly kind: 'partial-date';
  readonly year: number;
  readonly month: number | null;
  readonly day: number | null;
}

export interface Instant {
  readonly kind: 'instant';
  readonly iso: string;
}

export interface LegalTimeInterval {
  readonly kind: 'interval';
  readonly start: LegalTimeValue | null;
  readonly end: LegalTimeValue | null;
}

export interface UnknownLegalTime {
  readonly kind: 'unknown';
}

export interface RelativeLegalTime {
  readonly kind: 'relative';
  readonly expression: string;
  readonly adapterId: string;
}

export type LegalTimeValue =
  CalendarDate | PartialDate | Instant | LegalTimeInterval | UnknownLegalTime | RelativeLegalTime;

function requireIntegerInRange(value: number, min: number, max: number, label: string): number {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${label} must be an integer between ${min} and ${max}`);
  }
  return value;
}

export function createCalendarDate(year: number, month: number, day: number): CalendarDate {
  return deepFreeze({
    kind: 'date',
    year: requireIntegerInRange(year, 1, 9999, 'year'),
    month: requireIntegerInRange(month, 1, 12, 'month'),
    day: requireIntegerInRange(day, 1, 31, 'day'),
  });
}

export function createInstant(iso: string): Instant {
  return deepFreeze({ kind: 'instant', iso });
}

export interface QueryPosition {
  readonly legalTime: LegalTimeValue;
  readonly context: Readonly<Record<string, string>>;
}

export function createQueryPosition(input: {
  readonly legalTime: LegalTimeValue;
  readonly context?: Readonly<Record<string, string>>;
}): QueryPosition {
  return deepFreeze({ legalTime: input.legalTime, context: { ...input.context } });
}

export type TemporalRole =
  'enactment' | 'publication' | 'commencement' | 'applicability' | 'cessation';

export type TemporalResolutionState =
  'resolved' | 'partially_resolved' | 'unresolved' | 'conflicting';

export interface TemporalAssertion {
  readonly role: TemporalRole;
  readonly value: LegalTimeValue;
  readonly resolutionState: TemporalResolutionState;
  readonly ruleId: string | null;
  readonly sourceText: string | null;
  readonly provenance: Provenance;
}

export function createTemporalAssertion(input: {
  readonly role: TemporalRole;
  readonly value: LegalTimeValue;
  readonly resolutionState: TemporalResolutionState;
  readonly ruleId?: string | null;
  readonly sourceText?: string | null;
  readonly provenance: Provenance;
}): TemporalAssertion {
  return deepFreeze({
    role: input.role,
    value: input.value,
    resolutionState: input.resolutionState,
    ruleId: input.ruleId ?? null,
    sourceText: input.sourceText ?? null,
    provenance: input.provenance,
  });
}

export interface Assumption {
  readonly ruleId: string;
  readonly adapterId: string;
  readonly adapterVersion: string;
  readonly description: string;
}

export function createAssumption(input: {
  readonly ruleId: string;
  readonly adapterId: string;
  readonly adapterVersion: string;
  readonly description: string;
}): Assumption {
  return deepFreeze({
    ruleId: requireNonEmptyString(input.ruleId, 'ruleId'),
    adapterId: requireNonEmptyString(input.adapterId, 'adapterId'),
    adapterVersion: requireNonEmptyString(input.adapterVersion, 'adapterVersion'),
    description: requireNonEmptyString(input.description, 'description'),
  });
}
