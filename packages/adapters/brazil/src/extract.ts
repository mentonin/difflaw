import {
  createAdapterProvenance,
  createCalendarDate,
  createCitationAliasAssertion,
  createHeadingBlock,
  createLegalInstrument,
  createNoteBlock,
  createParagraphBlock,
  createProvision,
  createProvenance,
  createQuoteBlock,
  createTableBlock,
  createTemporalAssertion,
  createTextVersion,
  type CalendarDate,
  type ContentBlock,
  type LegalInstrument,
  type LegalInstrumentId,
  type Provision,
  type ProvisionId,
  type TemporalAssertion,
  type TextVersion,
} from '@difflaw/core';
import type {
  AdapterFinding,
  ExtractionCandidate,
  ExtractionOptions,
  ExtractionResult,
  SourceArtefactSnapshot,
} from '@difflaw/adapter-contract';
import { BRAZIL_ADAPTER_ID, BRAZIL_ADAPTER_VERSION, BRAZIL_RULE_IDS } from './constants.js';
import { ENACTED_EDITORIAL_STATUS, editorialStatusForCorrectionKind } from './editorial.js';
import { validateBrazilianCalendarDate } from './query-position.js';

interface DraftProvision {
  readonly id: ProvisionId;
  readonly localKind: string;
  readonly label: string;
  readonly blocks: ContentBlock[];
  readonly children: DraftProvision[];
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, '\u00a0')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function extractHtmlText(html: string): string {
  return decodeHtmlEntities(html.replace(/<\/?[^>]+>/g, ''));
}

function extractTextoDou(html: string): string {
  const startMarker = /<div[^>]*class=["'][^"']*\btexto-dou\b[^"']*["'][^>]*>/i.exec(html);
  if (!startMarker || startMarker.index === undefined) {
    throw new Error('Source artefact does not contain a texto-dou container');
  }
  const contentStart = startMarker.index + startMarker[0].length;
  const contentEnd = html.indexOf('</div>', contentStart);
  if (contentEnd === -1) {
    throw new Error('Source artefact has an unterminated texto-dou container');
  }
  return html.slice(contentStart, contentEnd);
}

const PORTUGUESE_MONTHS: Readonly<Record<string, number>> = {
  janeiro: 1,
  fevereiro: 2,
  março: 3,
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

function parsePortugueseDate(dayText: string, monthText: string, yearText: string): CalendarDate {
  const monthName = monthText.toLocaleLowerCase('pt-BR');
  const month = PORTUGUESE_MONTHS[monthName];
  if (!month) {
    throw new Error(`Unsupported Portuguese month in source artefact: ${monthName}`);
  }
  const date = createCalendarDate(
    Number.parseInt(yearText, 10),
    month,
    Number.parseInt(dayText, 10),
  );
  validateBrazilianCalendarDate(date);
  return date;
}

function parseBrazilianDate(text: string): CalendarDate {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!match) {
    throw new Error(`Unsupported Brazilian date format in source artefact: ${text}`);
  }
  const date = createCalendarDate(
    Number.parseInt(match[3] as string, 10),
    Number.parseInt(match[2] as string, 10),
    Number.parseInt(match[1] as string, 10),
  );
  validateBrazilianCalendarDate(date);
  return date;
}

function parseEnactmentDate(text: string): CalendarDate | null {
  const match = /^Brasília,\s+(\d{1,2})\s+de\s+([\p{L}]+)\s+de\s+(\d{4})\.?$/iu.exec(text.trim());
  return match
    ? parsePortugueseDate(match[1] as string, match[2] as string, match[3] as string)
    : null;
}

function resolveCommencement(
  text: string,
  publicationDate: CalendarDate,
): { readonly date: CalendarDate; readonly ruleId: string } | null {
  if (/entra em vigor na data de sua publicação/iu.test(text)) {
    return { date: publicationDate, ruleId: 'T-BR-R01' };
  }
  const fixedDate = /entra em vigor em\s+(\d{1,2})\s+de\s+([\p{L}]+)\s+de\s+(\d{4})/iu.exec(text);
  if (fixedDate) {
    return {
      date: parsePortugueseDate(
        fixedDate[1] as string,
        fixedDate[2] as string,
        fixedDate[3] as string,
      ),
      ruleId: 'T-BR-R03',
    };
  }
  return null;
}

function parseTableRows(innerHtml: string): string[][] {
  const rows: string[][] = [];
  const rowPattern = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  for (const rowMatch of innerHtml.matchAll(rowPattern)) {
    const cells: string[] = [];
    const cellPattern = /<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi;
    for (const cellMatch of rowMatch[1]?.matchAll(cellPattern) ?? []) {
      cells.push(extractHtmlText(cellMatch[1] as string));
    }
    rows.push(cells);
  }
  return rows;
}

function instrumentKindFor(citationLabel: string): string {
  if (/^Constituição\b/iu.test(citationLabel)) {
    return 'constituicao';
  }
  if (/^Emenda\s+Constitucional\b/iu.test(citationLabel)) {
    return 'emenda_constitucional';
  }
  if (/^Lei\s+Complementar\b/iu.test(citationLabel)) {
    return 'lei_complementar';
  }
  if (/^Lei\b/iu.test(citationLabel)) {
    return 'lei_ordinaria';
  }
  if (/^Decreto\b/iu.test(citationLabel)) {
    return 'decreto';
  }
  return 'unidade_generica';
}

const CONTAINER_KINDS: Readonly<Record<string, string>> = {
  capítulo: 'capitulo',
  capitulo: 'capitulo',
  título: 'titulo',
  titulo: 'titulo',
  seção: 'secao',
  secao: 'secao',
  subseção: 'subsecao',
  subsecao: 'subsecao',
  parte: 'parte',
  livro: 'livro',
  anexo: 'anexo',
  apêndice: 'apendice',
  apendice: 'apendice',
};

function createDraftProvision(
  id: ProvisionId,
  localKind: string,
  label: string,
  blocks: ContentBlock[] = [],
  children: DraftProvision[] = [],
): DraftProvision {
  return { id, localKind, label, blocks, children };
}

function toProvision(draft: DraftProvision): Provision {
  return createProvision({
    id: draft.id,
    localKind: draft.localKind,
    label: draft.label,
    blocks: draft.blocks,
    children: draft.children.map(toProvision),
  });
}

export function buildBrazilianProvenance(artefact: SourceArtefactSnapshot) {
  return createProvenance({
    officialSources: [artefact.source],
    captures: [artefact.capture],
    adapter: createAdapterProvenance({
      adapterId: BRAZIL_ADAPTER_ID,
      adapterVersion: BRAZIL_ADAPTER_VERSION,
      ruleIds: BRAZIL_RULE_IDS,
    }),
  });
}

function extractionError(
  ruleId: string,
  message: string,
  layer: AdapterFinding['layer'] = 'adapter',
): ExtractionResult {
  return {
    candidate: null,
    findings: [
      {
        layer,
        ruleId,
        severity: 'error',
        message,
        subject: { kind: 'capture', ref: 'artefact' },
        resolvingEvidence: 'A structurally conformant official-source artefact.',
      },
    ],
    ruleIds: [ruleId],
  };
}

function extractAttempt(
  artefact: SourceArtefactSnapshot,
  options: ExtractionOptions,
): ExtractionResult {
  const html = new TextDecoder('utf-8', { fatal: true }).decode(artefact.bytes);
  const publishedDateMatch =
    /<span[^>]*class=["'][^"']*\bpublicado-dou-data\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/i.exec(
      html,
    );
  if (!publishedDateMatch) {
    return extractionError(
      'V-BR-R09',
      'Source artefact does not expose a DOU publication date',
      'source_conformance',
    );
  }
  const publishedDateText = extractHtmlText(publishedDateMatch[1] as string).trim();
  let publicationDate: CalendarDate;
  try {
    publicationDate = parseBrazilianDate(publishedDateText);
  } catch (error) {
    return extractionError(
      'V-BR-R09',
      `Source artefact has an invalid DOU publication date: ${error instanceof Error ? error.message : String(error)}`,
      'source_conformance',
    );
  }
  if (
    artefact.source.publicationDate &&
    (artefact.source.publicationDate.year !== publicationDate.year ||
      artefact.source.publicationDate.month !== publicationDate.month ||
      artefact.source.publicationDate.day !== publicationDate.day)
  ) {
    return extractionError(
      'V-BR-R02',
      'Source publication date disagrees with capture provenance metadata',
      'adapter',
    );
  }

  const bodyHtml = extractTextoDou(html);
  const tokenPattern = /<(p|blockquote|table|aside)\b([^>]*)>([\s\S]*?)<\/\s*\1\s*>/gi;
  const tokens = Array.from(bodyHtml.matchAll(tokenPattern)).map((match) => ({
    tag: (match[1] as string).toLocaleLowerCase('en-US'),
    attributes: match[2] as string,
    inner: match[3] as string,
  }));

  const roots: DraftProvision[] = [];
  let identifica: string | null = null;
  let ementa: string | null = null;
  let enactmentDate: CalendarDate | null = null;
  let enactmentSourceText: string | null = null;
  let commencementDate: CalendarDate | null = null;
  let commencementRuleId: string | null = null;
  let commencementSourceText: string | null = null;
  let currentContainer: DraftProvision | null = null;
  let currentArticle: DraftProvision | null = null;
  let currentLeaf: DraftProvision | null = null;
  let currentIncisoParent: DraftProvision | null = null;

  const appendBlock = (block: ContentBlock) => {
    if (!currentLeaf) {
      throw new Error('Source artefact has content before any addressable Provision');
    }
    currentLeaf.blocks.push(block);
  };

  const trackCommencement = (text: string) => {
    const resolved = resolveCommencement(text, publicationDate);
    if (resolved) {
      commencementDate = resolved.date;
      commencementRuleId = resolved.ruleId;
      commencementSourceText = text;
    }
  };

  for (const token of tokens) {
    if (token.tag === 'p') {
      const classMatch = /class=["']([^"']*)["']/i.exec(token.attributes);
      const classes = classMatch ? (classMatch[1] as string).split(/\s+/) : [];
      const text = extractHtmlText(token.inner);
      const trimmed = text.trim();

      if (classes.includes('identifica')) {
        identifica = trimmed;
        continue;
      }
      if (classes.includes('ementa')) {
        ementa = text;
        continue;
      }
      if (!classes.includes('dou-paragraph')) {
        continue;
      }
      if (trimmed.length === 0) {
        continue;
      }

      const closingDate = parseEnactmentDate(trimmed);
      if (closingDate) {
        enactmentDate = closingDate;
        enactmentSourceText = trimmed;
        continue;
      }

      const containerMatch =
        /^(CAPÍTULO|TÍTULO|SEÇÃO|SUBSEÇÃO|PARTE|LIVRO|ANEXO|APÊNDICE|APENDICE)\s+([IVXLCDM\d]+)$/iu.exec(
          trimmed,
        );
      if (containerMatch) {
        const draft = createDraftProvision(
          options.ids.provisionId(),
          CONTAINER_KINDS[(containerMatch[1] as string).toLocaleLowerCase('pt-BR')] ??
            'unidade_generica',
          trimmed,
        );
        roots.push(draft);
        currentContainer = draft;
        currentArticle = null;
        currentLeaf = draft;
        currentIncisoParent = null;
        continue;
      }

      const articleMatch = /^(Art\.\s+\d+(?:[ºo]|\.)?(?:-[A-Z]+)?)\s+([\s\S]+)$/u.exec(trimmed);
      if (articleMatch) {
        const draft = createDraftProvision(
          options.ids.provisionId(),
          'artigo',
          articleMatch[1] as string,
          [createParagraphBlock(articleMatch[2] as string)],
        );
        (currentContainer ? currentContainer.children : roots).push(draft);
        currentArticle = draft;
        currentLeaf = draft;
        currentIncisoParent = draft;
        trackCommencement(articleMatch[2] as string);
        continue;
      }

      const paragraphMatch =
        /^((?:§\s*\d+\s*[ºo]?\.?)|(?:Parágrafo\s+único\.?))\s+([\s\S]+)$/u.exec(trimmed);
      if (paragraphMatch) {
        const parent = currentArticle;
        if (!parent) {
          throw new Error('Paragraph appears before any article Provision');
        }
        const draft = createDraftProvision(
          options.ids.provisionId(),
          'paragrafo',
          paragraphMatch[1] as string,
          [createParagraphBlock(paragraphMatch[2] as string)],
        );
        parent.children.push(draft);
        currentLeaf = draft;
        currentIncisoParent = draft;
        trackCommencement(paragraphMatch[2] as string);
        continue;
      }

      const incisoMatch = /^([IVXLCDM]+\s*[–—-])\s+([\s\S]+)$/u.exec(trimmed);
      if (incisoMatch) {
        const parent = currentIncisoParent;
        if (!parent) {
          throw new Error('Inciso appears before any parent Provision');
        }
        const draft = createDraftProvision(
          options.ids.provisionId(),
          'inciso',
          incisoMatch[1] as string,
          [createParagraphBlock(incisoMatch[2] as string)],
        );
        parent.children.push(draft);
        currentLeaf = draft;
        continue;
      }

      if (
        currentContainer &&
        currentContainer.children.length === 0 &&
        /^[\p{Lu}][\p{Lu}\s-]+$/u.test(trimmed)
      ) {
        currentContainer.blocks.push(createHeadingBlock(trimmed));
        continue;
      }

      if (!currentLeaf) {
        throw new Error(`Unsupported content before any Provision: ${trimmed}`);
      }
      currentLeaf.blocks.push(createParagraphBlock(trimmed));
      continue;
    }

    if (token.tag === 'blockquote') {
      appendBlock(createQuoteBlock(extractHtmlText(token.inner)));
      continue;
    }
    if (token.tag === 'table') {
      appendBlock(createTableBlock(parseTableRows(token.inner)));
      continue;
    }
    if (token.tag === 'aside') {
      appendBlock(createNoteBlock(extractHtmlText(token.inner)));
    }
  }

  if (!identifica) {
    return extractionError('V-BR-R02', 'Source artefact has no identifica title');
  }
  if (!enactmentDate) {
    return extractionError('V-BR-R02', 'Source artefact has no enactment date');
  }

  const findings: AdapterFinding[] = [];
  const provenance = buildBrazilianProvenance(artefact);
  const temporalAssertions: TemporalAssertion[] = [
    createTemporalAssertion({
      role: 'enactment',
      value: enactmentDate,
      resolutionState: 'resolved',
      ruleId: 'T-BR-02',
      sourceText: enactmentSourceText,
      provenance,
    }),
    createTemporalAssertion({
      role: 'publication',
      value: publicationDate,
      resolutionState: 'resolved',
      ruleId: 'T-BR-03',
      sourceText: publishedDateText,
      provenance,
    }),
  ];

  if (commencementSourceText && commencementDate && commencementRuleId) {
    temporalAssertions.push(
      createTemporalAssertion({
        role: 'commencement',
        value: commencementDate,
        resolutionState: 'resolved',
        ruleId: commencementRuleId,
        sourceText: commencementSourceText,
        provenance,
      }),
    );
  } else {
    temporalAssertions.push(
      createTemporalAssertion({
        role: 'commencement',
        value: { kind: 'unknown' },
        resolutionState: 'unresolved',
        ruleId: 'T-BR-R18',
        sourceText: null,
        provenance,
      }),
    );
    findings.push({
      layer: 'adapter',
      ruleId: 'T-BR-R18',
      severity: 'warning',
      message: 'No supported commencement clause was found; Commencement remains unresolved.',
      subject: { kind: 'temporal_assertion', ref: 'commencement' },
      resolvingEvidence:
        'Official source providing an express commencement clause or adapter-supported default.',
    });
  }

  const correction = options.correction;
  const editorialStatus = correction
    ? editorialStatusForCorrectionKind(correction.kind)
    : ENACTED_EDITORIAL_STATUS;

  let legalInstrument: LegalInstrument | null = null;
  let legalInstrumentId: LegalInstrumentId;
  if (correction) {
    legalInstrumentId = correction.originalLegalInstrumentId;
  } else {
    const aliases = artefact.capture.declaredAliases.map((alias) =>
      createCitationAliasAssertion({ alias, provenance }),
    );
    legalInstrument = createLegalInstrument({
      id: options.ids.legalInstrumentId(),
      localKind: instrumentKindFor(identifica),
      citationLabel: identifica,
      summary: ementa,
      aliases,
      provenance,
    });
    legalInstrumentId = legalInstrument.id;
  }

  const textVersion: TextVersion = createTextVersion({
    id: options.ids.textVersionId(),
    legalInstrumentId,
    editorialStatus,
    scope: { kind: 'whole-instrument' },
    provisions: roots.map(toProvision),
    temporalAssertions,
    provenance,
  });

  const candidate: ExtractionCandidate = {
    legalInstrument,
    textVersion,
    ruleIds: [...BRAZIL_RULE_IDS],
  };
  return {
    candidate,
    findings,
    ruleIds: [...BRAZIL_RULE_IDS],
  };
}

export function extractBrazilianTextVersion(
  artefact: SourceArtefactSnapshot,
  options: ExtractionOptions,
): ExtractionResult {
  try {
    return extractAttempt(artefact, options);
  } catch (error) {
    return extractionError(
      'V-BR-R03',
      `Source artefact could not be structurally extracted: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
