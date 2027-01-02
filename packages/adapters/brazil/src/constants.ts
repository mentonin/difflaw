export const BRAZIL_ADAPTER_ID = 'br';
export const BRAZIL_ADAPTER_VERSION = '0.1.0';
export const BRAZIL_TIME_ZONE = 'America/Sao_Paulo';
export const DATE_ONLY_BOUNDARY_RULE_ID = 'T-BR-09';

export const BRAZIL_CITATION_RULE_IDS = [
  'S-BR-18',
  'S-BR-19',
  'S-BR-20',
  'S-BR-21',
  'S-BR-22',
  'S-BR-23',
  'S-BR-24',
  'S-BR-25',
  'S-BR-26',
  'S-BR-27',
  'S-BR-28',
  'S-BR-29',
  'S-BR-30',
  'S-BR-31',
  'S-BR-32',
  'S-BR-33',
  'S-BR-34',
] as const;

export const BRAZIL_RULE_IDS = [
  'E-BR-01',
  'E-BR-02',
  'E-BR-03',
  'E-BR-04',
  'E-BR-05',
  'E-BR-R01',
  'E-BR-R02',
  'E-BR-R03',
  'E-BR-R04',
  'E-BR-R05',
  'E-BR-R06',
  'E-BR-R07',
  'E-BR-R08',
  'S-BR-02',
  'S-BR-04',
  ...BRAZIL_CITATION_RULE_IDS,
  'T-BR-02',
  'T-BR-03',
  'T-BR-09',
  'T-BR-R01',
  'T-BR-R03',
  'T-BR-R18',
  'V-BR-R01',
  'V-BR-R02',
  'V-BR-R03',
  'V-BR-R04',
  'V-BR-R09',
  'V-BR-R10',
  'V-BR-R11',
  'V-BR-R17',
  'V-BR-R21',
  'V-BR-R24',
] as const;

export const BRAZIL_CAPABILITIES = [
  'source-classification',
  'text-version-extraction',
  'candidate-validation',
  'citation-rendering',
  'citation-parsing',
  'reference-resolution',
  'date-only-query-expansion',
] as const;
