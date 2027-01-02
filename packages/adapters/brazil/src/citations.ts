import type { CitationPathSegment, CitationTarget } from '@difflaw/adapter-contract';

function normalizeSegment(localKind: string, label: string): string {
  switch (localKind) {
    case 'artigo':
      return label
        .replace(/^Art\.\s*/i, 'art. ')
        .replace(/^artigo\s+/i, 'art. ')
        .replace(/\.$/, '');
    case 'paragrafo':
      if (/^par[aá]grafo\s+[uú]nico/i.test(label)) {
        return 'parágrafo único';
      }
      return label.replace(/^par[aá]grafo\s+/i, '§ ').replace(/\.$/, '');
    case 'inciso': {
      const roman = /^([IVXLCDM]+)/i.exec(label)?.[1]?.toUpperCase();
      return roman ? `inciso ${roman}` : label;
    }
    case 'alinea': {
      const letter = /^([A-Za-z])/.exec(label)?.[1]?.toLowerCase();
      return letter ? `alínea ${letter}` : label;
    }
    case 'item': {
      const number = /^(\d+)/.exec(label)?.[1];
      return number ? `item ${number}` : label;
    }
    case 'subitem': {
      const number = /^(\d+)/.exec(label)?.[1];
      return number ? `subitem ${number}` : label;
    }
    case 'capitulo':
      return label.replace(/^CAPÍTULO/i, 'capítulo');
    case 'titulo':
      return label.replace(/^TÍTULO/i, 'título');
    case 'secao':
      return label.replace(/^SEÇÃO/i, 'seção');
    case 'subsecao':
      return label.replace(/^SUBSEÇÃO/i, 'subseção');
    case 'parte':
      return label.replace(/^PARTE/i, 'parte');
    case 'livro':
      return label.replace(/^LIVRO/i, 'livro');
    case 'anexo':
      return label.replace(/^anexo/i, 'Anexo');
    case 'apendice':
      return label.replace(/^ap[eê]ndice/i, 'Apêndice');
    case 'caput':
      return 'caput';
    default:
      return label;
  }
}

function prepositionFor(text: string): string {
  if (/^(Constituição|Lei|Emenda|Medida|Resolução|Proposta|Instrução|Súmula|Ordem)\b/i.test(text)) {
    return 'da';
  }
  if (
    /^(Decreto|Código|Ato|Regimento|Regulamento|Anexo|Apêndice|Estatuto|Tratado|Acordo|Parecer|Provimento)\b/i.test(
      text,
    )
  ) {
    return 'do';
  }
  return 'de';
}

function stripRangeToken(localKind: string, label: string): string {
  const normalized = normalizeSegment(localKind, label);
  switch (localKind) {
    case 'artigo':
      return normalized.replace(/^art\.\s*/i, '').replace(/\.$/, '');
    case 'paragrafo':
      return normalized.replace(/^(?:§+|parágrafo)\s*/i, '').replace(/\.$/, '');
    case 'inciso':
      return normalized.replace(/^inciso\s*/i, '');
    case 'alinea':
      return normalized.replace(/^alínea\s*/i, '');
    case 'item':
      return normalized.replace(/^item\s*/i, '');
    case 'subitem':
      return normalized.replace(/^subitem\s*/i, '');
    default:
      return normalized;
  }
}

function renderRangeSegment(
  endpointLocalKind: string,
  startLabel: string,
  endLabel: string,
): string {
  const start = stripRangeToken(endpointLocalKind, startLabel);
  const end = stripRangeToken(endpointLocalKind, endLabel);
  switch (endpointLocalKind) {
    case 'artigo':
      return `arts. ${start} a ${end}`;
    case 'paragrafo':
      return `§§ ${start} a ${end}`;
    case 'inciso':
      return `incisos ${start} a ${end}`;
    case 'alinea':
      return `alíneas ${start} a ${end}`;
    case 'item':
      return `itens ${start} a ${end}`;
    case 'subitem':
      return `subitens ${start} a ${end}`;
    default:
      return `${start} a ${end}`;
  }
}

function renderPath(segments: ReadonlyArray<CitationPathSegment>): string {
  return segments.map((segment) => normalizeSegment(segment.localKind, segment.label)).join(', ');
}

function attachContextQualifiers(
  pathText: string,
  qualifiers: ReadonlyArray<CitationPathSegment> | undefined,
): string {
  if (!qualifiers || qualifiers.length === 0) {
    return pathText;
  }
  let result = pathText;
  for (const qualifier of qualifiers) {
    const text = normalizeSegment(qualifier.localKind, qualifier.label);
    result = `${result} ${prepositionFor(text)} ${text}`;
  }
  return result;
}

function attachInstrument(pathText: string, instrumentCitationLabel: string | null): string {
  if (!instrumentCitationLabel) {
    return pathText;
  }
  return `${pathText} ${prepositionFor(instrumentCitationLabel)} ${instrumentCitationLabel}`;
}

function splitContextSegments(segments: ReadonlyArray<CitationPathSegment>): {
  readonly path: ReadonlyArray<CitationPathSegment>;
  readonly context: ReadonlyArray<CitationPathSegment>;
} {
  const path: CitationPathSegment[] = [];
  const context: CitationPathSegment[] = [];
  for (const segment of segments) {
    if (segment.localKind === 'anexo' || segment.localKind === 'apendice') {
      context.push(segment);
    } else {
      path.push(segment);
    }
  }
  return { path, context };
}

export function renderBrazilianCitation(target: CitationTarget): string {
  if (target.kind === 'instrument') {
    return target.instrumentCitationLabel;
  }
  if (target.kind === 'provision') {
    const split = splitContextSegments(target.provisionPath);
    const context = [...split.context, ...(target.contextQualifiers ?? [])];
    const mainPath = renderPath(split.path);
    const withContext = mainPath ? attachContextQualifiers(mainPath, context) : renderPath(context);
    return attachInstrument(withContext, target.instrumentCitationLabel);
  }
  const splitParent = splitContextSegments(target.parentPath);
  const context = [...splitParent.context, ...(target.contextQualifiers ?? [])];
  const parentText = renderPath(splitParent.path);
  const rangeText = renderRangeSegment(
    target.endpointLocalKind,
    target.startLabel,
    target.endLabel,
  );
  const mainText = parentText ? `${parentText}, ${rangeText}` : rangeText;
  return attachInstrument(
    attachContextQualifiers(mainText, context),
    target.instrumentCitationLabel,
  );
}
