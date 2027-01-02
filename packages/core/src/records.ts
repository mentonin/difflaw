export const RECORD_SCHEMA_VERSION = 1;

export const RECORD_KINDS = {
  legalInstrument: 'legal_instrument',
  textVersion: 'text_version',
  coverageDeclaration: 'coverage_declaration',
  sourceClassification: 'source_classification',
  validationFinding: 'validation_finding',
  intakeCandidate: 'intake_candidate',
  officialCorrection: 'official_correction',
} as const;

export type RecordKind = (typeof RECORD_KINDS)[keyof typeof RECORD_KINDS];
