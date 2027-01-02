import {
  createAdapterProvenance,
  createCalendarDate,
  createReference,
  createReferenceInstrumentCitation,
  type CalendarDate,
  type LegalInstrument,
  type Reference,
  type ReferenceInstrumentCitation,
  type ReferencePathSegment,
  type ReferenceResolutionState,
  type ReferenceTarget,
} from '@difflaw/core';
import type { ParsedCitation } from '@difflaw/adapter-contract';
import { BRAZIL_ADAPTER_ID, BRAZIL_ADAPTER_VERSION } from './constants.js';
import { validateBrazilianCalendarDate } from './query-position.js';

const MONTHS: Readonly<Record<string, number>> = {
  janeiro: 1,
  fevereiro: 2,
  marco: 3,
  abril: 4,
  maio: 5,
  junho: 6,
  julho: 7,
  agosto: 8,
  setembro: 9,
  outubro: 10,
  novembro: 11,
  dezembro: 12,
};

const MONTH_NAMES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;

interface InstrumentTypeInfo {
  readonly localKind: string;
  readonly canonicalType: string;
}

const TYPE_MAP: Readonly<Record<string, InstrumentTypeInfo>> = {
  'emenda constitucional de revisao': {
    localKind: 'emenda_constitucional_revisao',
    canonicalType: 'Emenda Constitucional de Revisão',
  },
  'emenda constitucional': {
    localKind: 'emenda_constitucional',
    canonicalType: 'Emenda Constitucional',
  },
  'lei complementar': { localKind: 'lei_complementar', canonicalType: 'Lei Complementar' },
  'lei delegada': { localKind: 'lei_delegada', canonicalType: 'Lei Delegada' },
  'decreto-lei': { localKind: 'decreto_lei', canonicalType: 'Decreto-Lei' },
  'decreto legislativo': { localKind: 'decreto_legislativo', canonicalType: 'Decreto Legislativo' },
  'medida provisoria': { localKind: 'medida_provisoria', canonicalType: 'Medida Provisória' },
  lei: { localKind: 'lei_ordinaria', canonicalType: 'Lei' },
  decreto: { localKind: 'decreto', canonicalType: 'Decreto' },
  resolucao: { localKind: 'resolucao', canonicalType: 'Resolução' },
  ecr: {
    localKind: 'emenda_constitucional_revisao',
    canonicalType: 'Emenda Constitucional de Revisão',
  },
  ec: { localKind: 'emenda_constitucional', canonicalType: 'Emenda Constitucional' },
  lc: { localKind: 'lei_complementar', canonicalType: 'Lei Complementar' },
  dl: { localKind: 'decreto_lei', canonicalType: 'Decreto-Lei' },
  mp: { localKind: 'medida_provisoria', canonicalType: 'Medida Provisória' },
};

const TYPE_RE =
  /^(Emenda\s+Constitucional\s+de\s+Revis[aã]o|Emenda\s+Constitucional|Lei\s+Complementar|Lei\s+Delegada|Decreto-Lei|Decreto\s+Legislativo|Medida\s+Provis[oó]ria|Lei|Decreto|ECR|EC|LC|DL|MP|Resolu[cç][aã]o)\b/i;

const GENERIC_INSTRUMENT_START =
  /^(Constitui[cç][aã]o|Lei|Decreto|Emenda|Medida|Resolu[cç][aã]o|Ato|C[oó]digo|Regimento|Regulamento|Proposta|Estatuto|Parecer|Portaria|Instru[cç][aã]o|Tratado|Acordo|Provimento|S[uú]mula|Ordem)\b/i;

const PROVISION_START =
  /^(art\.?|arts\.?|artigo|artigos|§|§§|par[aá]grafo|par[aá]grafos|inciso|incisos|al[ií]nea|al[ií]neas|item|itens|subitem|subitens|caput\b|[IVXLCDM]+\b)/i;

interface InstrumentDetails {
  readonly localKind: string;
  readonly number: string | null;
  readonly year: number | null;
  readonly date: CalendarDate | null;
}

interface InstrumentParse {
  readonly citation: ReferenceInstrumentCitation;
  readonly standard: boolean;
  readonly details: InstrumentDetails | null;
  readonly errors: ReadonlyArray<string>;
  readonly ruleIds: ReadonlyArray<string>;
}

function stripDiacritics(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function normalizeText(text: string): string {
  return stripDiacritics(text).toLowerCase().replace(/\s+/g, ' ').trim();
}

function normalizeNumber(value: string): string {
  return value.replace(/\./g, '').replace(/^0+(?=\d)/, '');
}

function looksLikeProvisionStart(text: string): boolean {
  return PROVISION_START.test(text.trim());
}

function looksLikePlausibleGenericInstrument(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) {
    return false;
  }
  if (GENERIC_INSTRUMENT_START.test(trimmed)) {
    return true;
  }
  return /^[\p{L}][\p{L}\s-]{0,30}\s*\/\s*\d{4}$/u.test(trimmed);
}

function parseMaybeDate(
  year: number,
  month: number,
  day: number,
): {
  readonly date: CalendarDate | null;
  readonly error: string | null;
} {
  try {
    const date = createCalendarDate(year, month, day);
    validateBrazilianCalendarDate(date);
    return { date, error: null };
  } catch (error) {
    return {
      date: null,
      error: `Invalid date in citation: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

function specialInstrumentCitation(trimmed: string): InstrumentParse | null {
  const norm = normalizeText(trimmed);
  if (
    norm === 'constituicao federal' ||
    norm === 'constituicao da republica federativa do brasil de 1988' ||
    norm === 'cf/1988' ||
    norm === 'cf88'
  ) {
    return {
      citation: createReferenceInstrumentCitation({
        rawText: trimmed,
        canonicalLabel: 'Constituição da República Federativa do Brasil de 1988',
      }),
      standard: true,
      details: {
        localKind: 'constituicao',
        number: null,
        year: 1988,
        date: null,
      },
      errors: [],
      ruleIds: ['S-BR-18', 'S-BR-26'],
    };
  }
  if (norm === 'adct' || norm === 'ato das disposicoes constitucionais transitorias') {
    return {
      citation: createReferenceInstrumentCitation({
        rawText: trimmed,
        canonicalLabel: 'Ato das Disposições Constitucionais Transitórias',
      }),
      standard: true,
      details: {
        localKind: 'ato_disposicoes_constitucionais_transitorias',
        number: null,
        year: 1988,
        date: null,
      },
      errors: [],
      ruleIds: ['S-BR-18', 'S-BR-26'],
    };
  }
  return null;
}

function parseDateSuffix(rest: string): {
  readonly date: CalendarDate | null;
  readonly year: number | null;
  readonly rest: string;
  readonly errors: ReadonlyArray<string>;
} {
  if (rest.length === 0) {
    return { date: null, year: null, rest: '', errors: [] };
  }
  const slashYear = /^\/\s*(\d{4})\s*$/.exec(rest);
  if (slashYear) {
    return {
      date: null,
      year: Number.parseInt(slashYear[1] as string, 10),
      rest: '',
      errors: [],
    };
  }
  const wordsDate = /^,?\s*de\s+(\d{1,2})\s+de\s+([\p{L}]+)\s+de\s+(\d{4})\.?\s*$/iu.exec(rest);
  if (wordsDate) {
    const monthName = stripDiacritics(wordsDate[2] as string).toLowerCase();
    const month = MONTHS[monthName];
    if (!month) {
      return {
        date: null,
        year: null,
        rest: '',
        errors: [`Unsupported month name in citation: ${wordsDate[2] as string}`],
      };
    }
    const parsed = parseMaybeDate(
      Number.parseInt(wordsDate[3] as string, 10),
      month,
      Number.parseInt(wordsDate[1] as string, 10),
    );
    return {
      date: parsed.date,
      year: parsed.date?.year ?? null,
      rest: '',
      errors: parsed.error ? [parsed.error] : [],
    };
  }
  const numericDate = /^,?\s*(?:de\s+)?(\d{2})\/(\d{2})\/(\d{4})\s*$/.exec(rest);
  if (numericDate) {
    const parsed = parseMaybeDate(
      Number.parseInt(numericDate[3] as string, 10),
      Number.parseInt(numericDate[2] as string, 10),
      Number.parseInt(numericDate[1] as string, 10),
    );
    return {
      date: parsed.date,
      year: parsed.date?.year ?? null,
      rest: '',
      errors: parsed.error ? [parsed.error] : [],
    };
  }
  const isoDate = /^,?\s*(?:de\s+)?(\d{4})-(\d{2})-(\d{2})\s*$/.exec(rest);
  if (isoDate) {
    const parsed = parseMaybeDate(
      Number.parseInt(isoDate[1] as string, 10),
      Number.parseInt(isoDate[2] as string, 10),
      Number.parseInt(isoDate[3] as string, 10),
    );
    return {
      date: parsed.date,
      year: parsed.date?.year ?? null,
      rest: '',
      errors: parsed.error ? [parsed.error] : [],
    };
  }
  const yearOnly = /^,?\s*de\s+(\d{4})\s*$/.exec(rest);
  if (yearOnly) {
    return {
      date: null,
      year: Number.parseInt(yearOnly[1] as string, 10),
      rest: '',
      errors: [],
    };
  }
  return { date: null, year: null, rest, errors: [] };
}

function canonicalInstrumentLabel(input: {
  readonly canonicalType: string;
  readonly numberRaw: string;
  readonly date: CalendarDate | null;
  readonly year: number | null;
}): string {
  if (input.date) {
    const monthName = MONTH_NAMES[input.date.month - 1] ?? String(input.date.month);
    return `${input.canonicalType} nº ${input.numberRaw}, de ${input.date.day} de ${monthName} de ${input.date.year}`;
  }
  if (input.year !== null) {
    return `${input.canonicalType} nº ${input.numberRaw}/${input.year}`;
  }
  return `${input.canonicalType} nº ${input.numberRaw}`;
}

function parseStandardInstrumentCitation(trimmed: string): InstrumentParse | null {
  const typeMatch = TYPE_RE.exec(trimmed);
  if (!typeMatch) {
    return null;
  }
  const typeInfo = TYPE_MAP[normalizeText(typeMatch[1] as string)];
  if (!typeInfo) {
    return null;
  }
  let rest = trimmed.slice(typeMatch[0].length);

  let hasAlias = false;
  const aliasMatch = /\s*\(([^()]+)\)\s*$/.exec(rest);
  if (aliasMatch) {
    hasAlias = true;
    rest = rest.slice(0, aliasMatch.index);
  }

  const numberMatch = /^\s*(?:(?:n[ºo°]\.?|n\.)\s*)?(\d[\d.]*)/i.exec(rest);
  if (!numberMatch) {
    return null;
  }
  const numberRaw = (numberMatch[1] as string).trim();
  rest = rest.slice(numberMatch[0].length).trim();

  const dateSuffix = parseDateSuffix(rest);
  const errors = [...dateSuffix.errors];
  if (dateSuffix.rest.trim().length > 0) {
    errors.push(`Unrecognized citation suffix: ${dateSuffix.rest.trim()}`);
  }
  const ruleIds = ['S-BR-19', 'S-BR-26'];
  if (hasAlias) {
    ruleIds.push('S-BR-18');
  }
  if (errors.length > 0) {
    ruleIds.push('S-BR-31');
  }

  return {
    citation: createReferenceInstrumentCitation({
      rawText: trimmed,
      canonicalLabel: canonicalInstrumentLabel({
        canonicalType: typeInfo.canonicalType,
        numberRaw,
        date: dateSuffix.date,
        year: dateSuffix.year,
      }),
    }),
    standard: true,
    details: {
      localKind: typeInfo.localKind,
      number: normalizeNumber(numberRaw),
      year: dateSuffix.year,
      date: dateSuffix.date,
    },
    errors,
    ruleIds,
  };
}

function parseInstrumentCitation(trimmed: string): InstrumentParse | null {
  const special = specialInstrumentCitation(trimmed);
  if (special) {
    return special;
  }
  const standard = parseStandardInstrumentCitation(trimmed);
  if (standard) {
    return standard;
  }
  if (!trimmed || looksLikeProvisionStart(trimmed)) {
    return null;
  }
  return {
    citation: createReferenceInstrumentCitation({ rawText: trimmed }),
    standard: false,
    details: null,
    errors: [],
    ruleIds: ['S-BR-19'],
  };
}

export function matchesBrazilianInstrumentCitation(
  citation: ReferenceInstrumentCitation,
  instrument: LegalInstrument,
): boolean {
  const rawNorm = normalizeText(citation.rawText);
  const canonicalNorm = citation.canonicalLabel ? normalizeText(citation.canonicalLabel) : null;
  const labelNorm = normalizeText(instrument.citationLabel);
  const aliasNorms = instrument.aliases.map((entry) => normalizeText(entry.alias));
  if (rawNorm === labelNorm || aliasNorms.includes(rawNorm)) {
    return true;
  }
  if (canonicalNorm && (canonicalNorm === labelNorm || aliasNorms.includes(canonicalNorm))) {
    return true;
  }

  const cfAliases = [
    'constituicao federal',
    'constituicao da republica federativa do brasil de 1988',
    'cf/1988',
    'cf88',
  ];
  if (
    (cfAliases.includes(rawNorm) || (canonicalNorm && cfAliases.includes(canonicalNorm))) &&
    instrument.localKind === 'constituicao' &&
    /1988/.test(instrument.citationLabel)
  ) {
    return true;
  }
  if (
    (rawNorm === 'adct' || rawNorm === 'ato das disposicoes constitucionais transitorias') &&
    instrument.localKind === 'ato_disposicoes_constitucionais_transitorias'
  ) {
    return true;
  }

  const citationParse = parseInstrumentCitation(citation.rawText);
  if (!citationParse?.standard || !citationParse.details) {
    return false;
  }
  const stored = parseInstrumentCitation(instrument.citationLabel);
  if (!stored?.standard || !stored.details) {
    return false;
  }
  if (stored.details.localKind !== citationParse.details.localKind) {
    return false;
  }
  if (citationParse.details.number !== null) {
    if (
      stored.details.number === null ||
      normalizeNumber(citationParse.details.number) !== normalizeNumber(stored.details.number)
    ) {
      return false;
    }
  }
  if (citationParse.details.date !== null && stored.details.date !== null) {
    if (
      citationParse.details.date.year !== stored.details.date.year ||
      citationParse.details.date.month !== stored.details.date.month ||
      citationParse.details.date.day !== stored.details.date.day
    ) {
      return false;
    }
  } else if (
    citationParse.details.year !== null &&
    stored.details.year !== null &&
    citationParse.details.year !== stored.details.year
  ) {
    return false;
  }
  return true;
}

export function normalizeBrazilianProvisionLabel(localKind: string, label: string): string {
  const basic = normalizeText(label);
  switch (localKind) {
    case 'artigo': {
      const match = /^(?:art\.?\s*|artigo\s*)?(\d+)(?:\s*[ºo°]?\.?)?(?:\s*-\s*([a-z]+))?\.?$/i.exec(
        label.trim(),
      );
      if (match) {
        return `artigo:${Number.parseInt(match[1] as string, 10)}${match[2] ? `-${match[2].toLowerCase()}` : ''}`;
      }
      return `artigo:${basic}`;
    }
    case 'paragrafo': {
      if (/^paragrafo\s+unico/i.test(basic)) {
        return 'paragrafo:unico';
      }
      const match = /^(?:§+\s*|paragrafo\s*)?(\d+)(?:\s*[ºo°]?\.?)?(?:\s*-\s*([a-z]+))?\.?$/i.exec(
        basic,
      );
      if (match) {
        return `paragrafo:${Number.parseInt(match[1] as string, 10)}${match[2] ? `-${match[2]}` : ''}`;
      }
      return `paragrafo:${basic}`;
    }
    case 'inciso': {
      const match = /^inciso\s+([ivxlcdm]+)/i.exec(basic) ?? /^([ivxlcdm]+)/i.exec(basic);
      return match ? `inciso:${(match[1] as string).toUpperCase()}` : `inciso:${basic}`;
    }
    case 'alinea': {
      const match = /^alinea\s+([a-z])/i.exec(basic) ?? /^([a-z])\)?/i.exec(basic);
      return match ? `alinea:${(match[1] as string).toLowerCase()}` : `alinea:${basic}`;
    }
    case 'item':
    case 'subitem': {
      const match =
        new RegExp(`^${localKind}\\s+(\\d+)`, 'i').exec(basic) ?? /^(\d+)(?:\.|\))?$/.exec(basic);
      return match
        ? `${localKind}:${Number.parseInt(match[1] as string, 10)}`
        : `${localKind}:${basic}`;
    }
    case 'caput':
      return 'caput';
    default:
      return `${localKind}:${basic}`;
  }
}

interface ProvisionParseResult {
  readonly targetKind: 'provision' | 'provision-range';
  readonly path: ReadonlyArray<ReferencePathSegment>;
  readonly range: {
    readonly parentPath: ReadonlyArray<ReferencePathSegment>;
    readonly endpointLocalKind: string;
    readonly startLabel: string;
    readonly endLabel: string;
  } | null;
  readonly unresolvedParts: ReadonlyArray<string>;
  readonly ambiguityNotes: ReadonlyArray<string>;
  readonly errors: ReadonlyArray<string>;
}

function parseArticleLabel(token: string): string | null {
  const trimmed = token.trim().replace(/^Art\.\s*/i, '');
  if (!/^\d+(?:[ºo°]?\.?)?(?:-[A-Za-z]+)?$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function parseRangeExpression(text: string): { start: string; end: string } | null {
  const match = /^(.+?)\s+(?:a|at[eé])\s+(.+)$/i.exec(text.trim());
  if (!match) {
    return null;
  }
  return { start: (match[1] as string).trim(), end: (match[2] as string).trim() };
}

function parseParagraphLabel(token: string): string | null {
  const trimmed = token.trim().replace(/^§+\s*/u, '');
  if (!/^\d+(?:[ºo°]?\.?)?(?:-[A-Za-z]+)?$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function parseProvisionComponents(text: string): ProvisionParseResult | null {
  let working = text.trim();

  const caputArticle = /^caput\s+(?:do|da|de)\s+(.+)$/i.exec(working);
  if (caputArticle) {
    working = `${(caputArticle[1] as string).trim()}, caput`;
  }

  const rawSegments = working
    .split(/[,;]/)
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0);
  if (rawSegments.length === 0) {
    return null;
  }

  const path: ReferencePathSegment[] = [];
  let range: ProvisionParseResult['range'] = null;
  const unresolvedParts: string[] = [];
  const ambiguityNotes: string[] = [];
  const errors: string[] = [];
  let lastKind: string | null = null;

  const pushSegment = (localKind: string, label: string) => {
    path.push({ localKind, label });
    lastKind = localKind;
  };

  for (const segment of rawSegments) {
    if (range) {
      errors.push(`Unexpected Provision component after range: ${segment}`);
      break;
    }

    if (/^caput\s*$/i.test(segment)) {
      pushSegment('caput', 'caput');
      continue;
    }

    if (/^par[aá]grafo\s+[uú]nico\.?$/i.test(segment)) {
      pushSegment('paragrafo', 'Parágrafo único');
      continue;
    }

    const articleMatch = /^(arts\.?|artigos?|art\.?)\s+(.+)$/i.exec(segment);
    if (articleMatch) {
      const keyword = (articleMatch[1] as string).toLowerCase();
      const plural = keyword.startsWith('arts') || keyword.startsWith('artigos');
      const body = (articleMatch[2] as string).replace(/^n[ºo°]\.?\s*/i, '').trim();
      const maybeRange = parseRangeExpression(body);
      if (maybeRange) {
        const start = parseArticleLabel(maybeRange.start);
        const end = parseArticleLabel(maybeRange.end);
        if (!start || !end) {
          unresolvedParts.push(segment);
        } else {
          range = {
            parentPath: [...path],
            endpointLocalKind: 'artigo',
            startLabel: start,
            endLabel: end,
          };
        }
        continue;
      }
      const label = parseArticleLabel(body);
      if (!label) {
        unresolvedParts.push(segment);
        continue;
      }
      if (plural) {
        ambiguityNotes.push(`Plural article citation "${segment}" does not name a single range`);
      }
      pushSegment('artigo', `Art. ${label}`);
      continue;
    }

    const paragraphMatch = /^(§§|§|par[aá]grafos?)\s*(.+)$/i.exec(segment);
    if (paragraphMatch) {
      const keyword = (paragraphMatch[1] as string).toLowerCase();
      const plural = keyword === '§§' || keyword === 'parágrafos' || keyword === 'paragrafos';
      const body = (paragraphMatch[2] as string).replace(/^n[ºo°]\.?\s*/i, '').trim();
      const maybeRange = parseRangeExpression(body);
      if (maybeRange) {
        const start = parseParagraphLabel(maybeRange.start);
        const end = parseParagraphLabel(maybeRange.end);
        if (!start || !end) {
          unresolvedParts.push(segment);
        } else {
          range = {
            parentPath: [...path],
            endpointLocalKind: 'paragrafo',
            startLabel: start,
            endLabel: end,
          };
        }
        continue;
      }
      const label = parseParagraphLabel(body);
      if (!label) {
        unresolvedParts.push(segment);
        continue;
      }
      if (plural) {
        ambiguityNotes.push(`Plural paragraph citation "${segment}" does not name a single range`);
      }
      pushSegment('paragrafo', `§ ${label}`);
      continue;
    }

    const incisoMatch = /^incisos?\s+(.+)$/i.exec(segment);
    if (incisoMatch) {
      const keyword = (segment.match(/^incisos?/i)?.[0] ?? 'inciso').toLowerCase();
      const plural = keyword === 'incisos';
      const body = (incisoMatch[1] as string).trim().replace(/[–—-]\s*$/, '');
      const maybeRange = parseRangeExpression(body);
      if (maybeRange) {
        if (!/^[IVXLCDM]+$/i.test(maybeRange.start) || !/^[IVXLCDM]+$/i.test(maybeRange.end)) {
          unresolvedParts.push(segment);
        } else {
          range = {
            parentPath: [...path],
            endpointLocalKind: 'inciso',
            startLabel: maybeRange.start.toUpperCase(),
            endLabel: maybeRange.end.toUpperCase(),
          };
        }
        continue;
      }
      if (!/^[IVXLCDM]+$/i.test(body)) {
        unresolvedParts.push(segment);
        continue;
      }
      if (plural) {
        ambiguityNotes.push(`Plural inciso citation "${segment}" does not name a single range`);
      }
      pushSegment('inciso', body.toUpperCase());
      continue;
    }

    const alineaMatch = /^al[ií]neas?\s+(.+)$/i.exec(segment);
    if (alineaMatch) {
      const keyword = (segment.match(/^al[ií]neas?/i)?.[0] ?? 'alínea').toLowerCase();
      const plural = keyword.startsWith('alínea') && keyword.endsWith('s');
      const body = (alineaMatch[1] as string).trim();
      const maybeRange = parseRangeExpression(body);
      if (maybeRange) {
        const start = /^([A-Za-z])\)?$/.exec(maybeRange.start)?.[1];
        const end = /^([A-Za-z])\)?$/.exec(maybeRange.end)?.[1];
        if (!start || !end) {
          unresolvedParts.push(segment);
        } else {
          range = {
            parentPath: [...path],
            endpointLocalKind: 'alinea',
            startLabel: start.toLowerCase(),
            endLabel: end.toLowerCase(),
          };
        }
        continue;
      }
      const letter = /^([A-Za-z])\)?$/.exec(body)?.[1];
      if (!letter) {
        unresolvedParts.push(segment);
        continue;
      }
      if (plural) {
        ambiguityNotes.push(`Plural alínea citation "${segment}" does not name a single range`);
      }
      pushSegment('alinea', letter.toLowerCase());
      continue;
    }

    const itemMatch = /^(sub)?itens?\s+(.+)$/i.exec(segment);
    if (itemMatch) {
      const localKind = itemMatch[1] ? 'subitem' : 'item';
      const keywordText = (segment.match(/^(?:sub)?itens?/i)?.[0] ?? 'item').toLowerCase();
      const plural = keywordText.endsWith('itens');
      const body = (itemMatch[2] as string).trim();
      const maybeRange = parseRangeExpression(body);
      if (maybeRange) {
        if (!/^\d+$/.test(maybeRange.start) || !/^\d+$/.test(maybeRange.end)) {
          unresolvedParts.push(segment);
        } else {
          range = {
            parentPath: [...path],
            endpointLocalKind: localKind,
            startLabel: maybeRange.start,
            endLabel: maybeRange.end,
          };
        }
        continue;
      }
      if (!/^\d+$/.test(body)) {
        unresolvedParts.push(segment);
        continue;
      }
      if (plural) {
        ambiguityNotes.push(
          `Plural ${localKind} citation "${segment}" does not name a single range`,
        );
      }
      pushSegment(localKind, body);
      continue;
    }

    if (/^[IVXLCDM]+$/.test(segment)) {
      if (lastKind === 'artigo' || lastKind === 'paragrafo') {
        pushSegment('inciso', segment);
      } else {
        ambiguityNotes.push(
          `Bare Roman numeral "${segment}" without "inciso" keyword is ambiguous`,
        );
        path.push({ localKind: 'inciso', label: segment });
        lastKind = 'inciso';
      }
      continue;
    }

    unresolvedParts.push(segment);
  }

  if (range) {
    return {
      targetKind: 'provision-range',
      path: [],
      range,
      unresolvedParts,
      ambiguityNotes,
      errors,
    };
  }
  if (path.length === 0) {
    if (unresolvedParts.length === 0) {
      return null;
    }
    return {
      targetKind: 'provision',
      path: [{ localKind: 'unresolved', label: unresolvedParts.join(' ') }],
      range: null,
      unresolvedParts,
      ambiguityNotes,
      errors,
    };
  }
  return {
    targetKind: 'provision',
    path,
    range: null,
    unresolvedParts,
    ambiguityNotes,
    errors,
  };
}

function parseContextQualifier(text: string): ReferencePathSegment | null {
  const trimmed = text.trim().replace(/\.$/, '');
  const norm = normalizeText(trimmed);
  if (/^anexo\b/.test(norm)) {
    return {
      localKind: 'anexo',
      label: trimmed.replace(/^anexo/i, 'Anexo'),
    };
  }
  if (/^apendice\b/.test(norm)) {
    return {
      localKind: 'apendice',
      label: trimmed.replace(/^ap[eê]ndice/i, 'Apêndice'),
    };
  }
  return null;
}

function prepositionCandidates(text: string): Array<{ index: number; length: number }> {
  const candidates: Array<{ index: number; length: number }> = [];
  const pattern = /\b(?:da|do|de)\b/gi;
  for (const match of text.matchAll(pattern)) {
    if (match.index !== undefined) {
      candidates.push({ index: match.index, length: match[0].length });
    }
  }
  return candidates;
}

interface ExtractedProvisionText {
  readonly text: string;
  readonly qualifiers: ReadonlyArray<ReferencePathSegment>;
}

function extractContextQualifiers(text: string): ExtractedProvisionText {
  let working = text.trim();
  const qualifiers: ReferencePathSegment[] = [];
  let changed = true;
  while (changed) {
    changed = false;
    const candidates = prepositionCandidates(working);
    for (let index = candidates.length - 1; index >= 0; index -= 1) {
      const candidate = candidates[index] as { index: number; length: number };
      const head = working
        .slice(0, candidate.index)
        .replace(/[,;]\s*$/, '')
        .trim();
      const tail = working.slice(candidate.index + candidate.length).trim();
      if (!head || !tail) {
        continue;
      }
      const qualifier = parseContextQualifier(tail);
      if (!qualifier) {
        continue;
      }
      qualifiers.unshift(qualifier);
      working = head;
      changed = true;
      break;
    }
  }
  return { text: working, qualifiers };
}

function targetHasParsedStructure(target: ReferenceTarget): boolean {
  switch (target.kind) {
    case 'instrument':
      return target.instrument !== null;
    case 'provision':
    case 'provision-subtree':
      return target.path.some((segment) => segment.localKind !== 'unresolved');
    case 'provision-range':
      return true;
    case 'inline-locality':
      return true;
  }
}

function resolutionStateForParse(input: {
  readonly target: ReferenceTarget;
  readonly errors: ReadonlyArray<string>;
  readonly unresolvedParts: ReadonlyArray<string>;
  readonly ambiguityNotes: ReadonlyArray<string>;
}): ReferenceResolutionState {
  if (input.errors.length > 0) {
    return 'unresolved';
  }
  if (input.ambiguityNotes.length > 0) {
    return 'ambiguous';
  }
  if (input.unresolvedParts.length > 0) {
    return targetHasParsedStructure(input.target) ? 'partially_resolved' : 'unresolved';
  }
  return 'partially_resolved';
}

function buildProvisionTarget(
  instrument: ReferenceInstrumentCitation | null,
  parsed: ProvisionParseResult,
): ReferenceTarget {
  if (parsed.range && parsed.targetKind === 'provision-range') {
    return {
      kind: 'provision-range',
      instrument,
      parentPath: parsed.range.parentPath,
      endpointLocalKind: parsed.range.endpointLocalKind,
      startLabel: parsed.range.startLabel,
      endLabel: parsed.range.endLabel,
    };
  }
  return {
    kind: 'provision',
    instrument,
    path: parsed.path,
  };
}

function ruleIdsForProvisionParse(
  parsed: ProvisionParseResult,
  qualifiers: ReadonlyArray<ReferencePathSegment>,
): string[] {
  const rules = new Set<string>();
  const kinds = new Set<string>();
  for (const segment of parsed.path) {
    if (segment.localKind !== 'unresolved') {
      kinds.add(segment.localKind);
    }
  }
  if (parsed.range) {
    kinds.add(parsed.range.endpointLocalKind);
    rules.add('S-BR-28');
  }
  if (parsed.range || kinds.size > 0) {
    rules.add('S-BR-27');
  }
  if (kinds.has('artigo')) {
    rules.add('S-BR-20');
  }
  if (kinds.has('paragrafo')) {
    rules.add('S-BR-21');
  }
  if (kinds.has('inciso')) {
    rules.add('S-BR-22');
  }
  if (kinds.has('alinea')) {
    rules.add('S-BR-23');
  }
  if (kinds.has('item') || kinds.has('subitem')) {
    rules.add('S-BR-24');
  }
  if (qualifiers.length > 0) {
    rules.add('S-BR-29');
  }
  if (
    parsed.errors.length > 0 ||
    parsed.ambiguityNotes.length > 0 ||
    parsed.unresolvedParts.length > 0
  ) {
    rules.add('S-BR-31');
  }
  return [...rules];
}

function buildReference(input: {
  readonly rawCitationText: string;
  readonly target: ReferenceTarget;
  readonly contextQualifiers?: ReadonlyArray<ReferencePathSegment>;
  readonly unresolvedParts?: ReadonlyArray<string>;
  readonly ambiguityNotes?: ReadonlyArray<string>;
  readonly errors?: ReadonlyArray<string>;
  readonly ruleIds: ReadonlyArray<string>;
}): Reference {
  const errors = input.errors ?? [];
  const unresolvedParts = [...(input.unresolvedParts ?? []), ...errors];
  const ambiguityNotes = input.ambiguityNotes ?? [];
  return createReference({
    rawCitationText: input.rawCitationText,
    target: input.target,
    contextQualifiers: input.contextQualifiers ?? [],
    versionQualifier: null,
    timeQualifier: null,
    unresolvedParts,
    ambiguityNotes,
    resolutionState: resolutionStateForParse({
      target: input.target,
      errors,
      unresolvedParts,
      ambiguityNotes,
    }),
    parseProvenance: createAdapterProvenance({
      adapterId: BRAZIL_ADAPTER_ID,
      adapterVersion: BRAZIL_ADAPTER_VERSION,
      ruleIds: [...new Set(input.ruleIds)].sort(),
    }),
  });
}

function resultFromReference(
  reference: Reference,
  errorMessages: ReadonlyArray<string> = [],
): ParsedCitation {
  return {
    references: [reference],
    errors: [...errorMessages],
    ruleIds: [...reference.parseProvenance.ruleIds],
  };
}

export function parseBrazilianCitation(rawCitationText: string): ParsedCitation {
  const trimmed = rawCitationText.trim();
  if (!trimmed) {
    return {
      references: [],
      errors: ['Citation text is empty'],
      ruleIds: [],
    };
  }

  if (!looksLikeProvisionStart(trimmed)) {
    const instrument = parseInstrumentCitation(trimmed);
    if (instrument) {
      const reference = buildReference({
        rawCitationText,
        target: { kind: 'instrument', instrument: instrument.citation },
        errors: instrument.errors,
        ruleIds: instrument.ruleIds,
      });
      return resultFromReference(reference, instrument.errors);
    }
  }

  const candidates = prepositionCandidates(trimmed);
  for (let index = candidates.length - 1; index >= 0; index -= 1) {
    const candidate = candidates[index] as { index: number; length: number };
    const head = trimmed
      .slice(0, candidate.index)
      .replace(/[,;]\s*$/, '')
      .trim();
    const tail = trimmed.slice(candidate.index + candidate.length).trim();
    if (!head || !tail) {
      continue;
    }

    const contextQualifier = parseContextQualifier(tail);
    if (contextQualifier) {
      const parsedHead = parseProvisionComponents(head);
      if (parsedHead && parsedHead.unresolvedParts.length === 0) {
        const ruleIds = [...ruleIdsForProvisionParse(parsedHead, [contextQualifier])];
        const reference = buildReference({
          rawCitationText,
          target: buildProvisionTarget(null, parsedHead),
          contextQualifiers: [contextQualifier],
          ambiguityNotes: parsedHead.ambiguityNotes,
          errors: parsedHead.errors,
          ruleIds,
        });
        return resultFromReference(reference, parsedHead.errors);
      }
      continue;
    }

    if (looksLikeProvisionStart(tail)) {
      continue;
    }
    const instrument = parseInstrumentCitation(tail);
    if (!instrument || (!instrument.standard && !looksLikePlausibleGenericInstrument(tail))) {
      continue;
    }
    const extractedHead = extractContextQualifiers(head);
    const parsedHead = parseProvisionComponents(extractedHead.text);
    if (!parsedHead) {
      continue;
    }
    const hasResolvedProvisionPart =
      parsedHead.range !== null ||
      parsedHead.path.some((segment) => segment.localKind !== 'unresolved');
    if (!hasResolvedProvisionPart) {
      continue;
    }
    const ruleIds = [
      ...ruleIdsForProvisionParse(parsedHead, extractedHead.qualifiers),
      ...instrument.ruleIds,
    ];
    const reference = buildReference({
      rawCitationText,
      target: buildProvisionTarget(instrument.citation, parsedHead),
      contextQualifiers: extractedHead.qualifiers,
      ambiguityNotes: parsedHead.ambiguityNotes,
      unresolvedParts: parsedHead.unresolvedParts,
      errors: [...instrument.errors, ...parsedHead.errors],
      ruleIds,
    });
    return resultFromReference(reference, [...instrument.errors, ...parsedHead.errors]);
  }

  const whole = parseProvisionComponents(trimmed);
  if (whole) {
    const ruleIds = ruleIdsForProvisionParse(whole, []);
    const reference = buildReference({
      rawCitationText,
      target: buildProvisionTarget(null, whole),
      ambiguityNotes: whole.ambiguityNotes,
      errors: whole.errors,
      unresolvedParts: whole.unresolvedParts,
      ruleIds,
    });
    return resultFromReference(reference, whole.errors);
  }

  return {
    references: [],
    errors: [`Could not parse citation: ${rawCitationText}`],
    ruleIds: [],
  };
}
