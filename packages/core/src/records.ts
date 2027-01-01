export const RECORD_SCHEMA_VERSION = 1;

export const RECORD_KINDS = {
  legalInstrument: 'legal_instrument',
  textVersion: 'text_version',
  coverageDeclaration: 'coverage_declaration',
} as const;

export type RecordKind = (typeof RECORD_KINDS)[keyof typeof RECORD_KINDS];
