export const BRAZIL_ADAPTER_ID = 'br';
export const BRAZIL_ADAPTER_VERSION = '0.1.0';
export const BRAZIL_TIME_ZONE = 'America/Sao_Paulo';
export const DATE_ONLY_BOUNDARY_RULE_ID = 'T-BR-09';

export const BRAZIL_RULE_IDS = [
  'E-BR-02',
  'E-BR-05',
  'S-BR-02',
  'S-BR-04',
  'S-BR-20',
  'S-BR-22',
  'S-BR-30',
  'T-BR-09',
  'T-BR-R01',
  'T-BR-R03',
] as const;

export const BRAZIL_CAPABILITIES = [
  'source-classification',
  'text-version-extraction',
  'citation-rendering',
  'date-only-query-expansion',
] as const;
