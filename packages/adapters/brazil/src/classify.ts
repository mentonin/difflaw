import { createCalendarDate, type CalendarDate } from '@difflaw/core';
import {
  compareCalendarDates,
  type CorrectionClassification,
  type CorrectionClassificationContext,
  type SourceArtefactSnapshot,
  type SourceClassification,
} from '@difflaw/adapter-contract';
import {
  COMPILED_EDITORIAL_STATUS,
  CONSOLIDATED_EDITORIAL_STATUS,
  ENACTED_EDITORIAL_STATUS,
  editorialStatusForCorrectionKind,
} from './editorial.js';
import { validateBrazilianCalendarDate } from './query-position.js';

function decodeUtf8(bytes: Uint8Array): string | null {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

function publishedDouDate(html: string): CalendarDate | null {
  const match =
    /<span[^>]*class=["'][^"']*\bpublicado-dou-data\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/i.exec(
      html,
    );
  if (!match) {
    return null;
  }
  const text = (match[1] ?? '').replace(/<[^>]+>/g, '').trim();
  const dateMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!dateMatch) {
    return null;
  }
  try {
    const date = createCalendarDate(
      Number.parseInt(dateMatch[3] as string, 10),
      Number.parseInt(dateMatch[2] as string, 10),
      Number.parseInt(dateMatch[1] as string, 10),
    );
    validateBrazilianCalendarDate(date);
    return date;
  } catch {
    return null;
  }
}

function isDouActPage(html: string): boolean {
  return (
    /class=["'][^"']*\btexto-dou\b[^"']*["']/i.test(html) &&
    /class=["'][^"']*\bidentifica\b[^"']*["']/i.test(html) &&
    /class=["'][^"']*\bpublicado-dou-data\b[^"']*["']/i.test(html)
  );
}

function isConsolidatedPage(html: string): boolean {
  return (
    /class=["'][^"']*\b(texto-consolidado|consolidado)\b/i.test(html) ||
    /\btexto\s+consolidado\b/iu.test(html)
  );
}

function isCompiledPage(html: string): boolean {
  return (
    /class=["'][^"']*\b(texto-compilado|compilado|texto-atualizado|norma-atualizada)\b/i.test(
      html,
    ) ||
    /\b(texto\s+compilado|texto\s+atualizado|norma\s+atualizada|compila[cç][aã]o)\b/iu.test(html)
  );
}

function correctionResult(
  kind: string,
  policyRuleId: string,
  classification: CorrectionClassification['classification'],
  emitsCorrectedTextVersion: boolean,
  detail: string,
): CorrectionClassification {
  return {
    kind,
    policyRuleId,
    classification,
    emitsCorrectedTextVersion,
    detail,
  };
}

function classifyCorrection(
  artefact: SourceArtefactSnapshot,
  html: string,
  context: CorrectionClassificationContext,
): CorrectionClassification {
  const kind = context.kind;
  const sourceBasis = context.sourceBasis;
  const publicationDate = publishedDouDate(html) ?? artefact.source.publicationDate;

  if (kind === 'errata') {
    return correctionResult(
      kind,
      'E-BR-R08',
      'non_legal_correction',
      false,
      'Errata or page-level fix is source/editorial metadata, not an official correction or Legal change.',
    );
  }

  if (
    kind === 'retificacao' &&
    sourceBasis &&
    /art\.?\s*74.*§\s*3|não\s+afeta.*(substância|alcance)|não\s+altera.*(substância|alcance)/iu.test(
      sourceBasis,
    )
  ) {
    return correctionResult(
      kind,
      'E-BR-R05',
      'non_legal_correction',
      true,
      'Explicit art. 74, § 3º material retification with no normative change.',
    );
  }

  if (
    !context.originalCaptureFound ||
    !context.originalTextVersionId ||
    !context.originalLegalInstrumentId ||
    context.originalCommencementResolution !== 'resolved' ||
    !context.originalCommencementDate ||
    !publicationDate
  ) {
    return correctionResult(
      kind,
      'E-BR-R07',
      'unresolved',
      false,
      'Correction timing, intent, or original publication/commencement evidence is unresolved.',
    );
  }

  const beforeCommencement =
    compareCalendarDates(publicationDate, context.originalCommencementDate) < 0;

  if (beforeCommencement) {
    if (kind === 'retificacao') {
      return correctionResult(
        kind,
        'E-BR-R01',
        'non_legal_correction',
        true,
        'Pre-commencement retification is a non-legal correction; the original publication remains preserved.',
      );
    }
    if (kind === 'republicacao') {
      return correctionResult(
        kind,
        'E-BR-R02',
        'non_legal_correction',
        true,
        'Pre-commencement republication is a non-legal correction; the original publication remains preserved.',
      );
    }
  }

  if (kind === 'retificacao') {
    if (
      sourceBasis &&
      /vig[êe]ncia|entra\s+em\s+vigor|prazo|termo|data|vacatio|vacância/iu.test(sourceBasis)
    ) {
      return correctionResult(
        kind,
        'E-BR-R06',
        'legal_change_candidate',
        true,
        'Post-commencement retification affects a date, vigência term, or legally operative scope.',
      );
    }
    return correctionResult(
      kind,
      'E-BR-R03',
      'legal_change_candidate',
      true,
      'Post-commencement retification changing enacted wording is a Legal-change candidate.',
    );
  }

  if (kind === 'republicacao') {
    return correctionResult(
      kind,
      'E-BR-R04',
      sourceBasis &&
        /não\s+altera.*(conte[úu]do|texto|normativ)|mera.*(publica[cç][aã]o|conformidade)|conforme.*original\s+assinado|corrige.*publica[cç][aã]o/iu.test(
          sourceBasis,
        )
        ? 'non_legal_correction'
        : 'legal_change_candidate',
      true,
      'Post-commencement republication classification follows the source-backed correction intent.',
    );
  }

  return correctionResult(
    kind,
    'E-BR-R07',
    'unresolved',
    false,
    `Unsupported correction kind: ${kind}`,
  );
}

export function classifyBrazilianSourceArtefact(
  artefact: SourceArtefactSnapshot,
  context?: { readonly correction?: CorrectionClassificationContext },
): SourceClassification {
  if (artefact.mediaType.toLowerCase() !== 'text/html') {
    return {
      recognised: false,
      sourceRole: 'unknown',
      artefactKind: 'unknown',
      editorialStatus: null,
      supportsExtraction: false,
      correction: null,
      ruleIds: ['E-BR-02'],
      detail: `Unsupported media type for the Brazilian adapter: ${artefact.mediaType}`,
    };
  }
  const html = decodeUtf8(artefact.bytes);
  if (html === null) {
    return {
      recognised: false,
      sourceRole: 'unknown',
      artefactKind: 'unknown',
      editorialStatus: null,
      supportsExtraction: false,
      correction: null,
      ruleIds: ['E-BR-02'],
      detail: 'Source artefact is not valid UTF-8 HTML',
    };
  }
  if (isDouActPage(html)) {
    if (context?.correction) {
      const correction = classifyCorrection(artefact, html, context.correction);
      const artefactKind =
        correction.kind === 'retificacao'
          ? 'dou_retificacao_page'
          : correction.kind === 'republicacao'
            ? 'dou_republicacao_page'
            : 'dou_errata_page';
      return {
        recognised: true,
        sourceRole: 'official_publication',
        artefactKind,
        editorialStatus: editorialStatusForCorrectionKind(correction.kind),
        supportsExtraction: correction.emitsCorrectedTextVersion,
        correction,
        ruleIds: ['E-BR-02', 'E-BR-05', correction.policyRuleId],
        detail: correction.detail,
      };
    }
    return {
      recognised: true,
      sourceRole: 'official_publication',
      artefactKind: 'dou_act_page',
      editorialStatus: ENACTED_EDITORIAL_STATUS,
      supportsExtraction: true,
      correction: null,
      ruleIds: ['E-BR-02', 'E-BR-05'],
      detail: 'DOU HTML act page classified as original enacted publication.',
    };
  }
  if (isConsolidatedPage(html)) {
    return {
      recognised: true,
      sourceRole: 'official_compilation',
      artefactKind: 'consolidated_portal_html',
      editorialStatus: CONSOLIDATED_EDITORIAL_STATUS,
      supportsExtraction: false,
      correction: null,
      ruleIds: ['E-BR-02', 'E-BR-03', 'E-BR-05'],
      detail:
        'Official-origin editorial consolidated text classified as official compiled/consolidated text; not enacted text.',
    };
  }
  if (isCompiledPage(html)) {
    return {
      recognised: true,
      sourceRole: 'official_compilation',
      artefactKind: 'compiled_portal_html',
      editorialStatus: COMPILED_EDITORIAL_STATUS,
      supportsExtraction: false,
      correction: null,
      ruleIds: ['E-BR-02', 'E-BR-03', 'E-BR-05'],
      detail:
        'Official-origin editorial compiled text classified as official compiled text; not enacted text.',
    };
  }
  return {
    recognised: false,
    sourceRole: 'unknown',
    artefactKind: 'unknown',
    editorialStatus: null,
    supportsExtraction: false,
    correction: null,
    ruleIds: ['E-BR-02'],
    detail: 'HTML artefact does not match a recognised Brazilian official-source structure',
  };
}
