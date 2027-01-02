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
  'E-BR-02',
  'E-BR-05',
  'S-BR-02',
  'S-BR-04',
  ...BRAZIL_CITATION_RULE_IDS,
  'T-BR-09',
  'T-BR-R01',
  'T-BR-R03',
] as const;

export const BRAZIL_CAPABILITIES = [
  'source-classification',
  'text-version-extraction',
  'citation-rendering',
  'citation-parsing',
  'reference-resolution',
  'date-only-query-expansion',
] as const;
