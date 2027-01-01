import type { CitationTarget } from '@difflaw/adapter-contract';

function normalizeSegment(localKind: string, label: string): string {
  switch (localKind) {
    case 'artigo':
      return label.replace(/^Art\.\s*/i, 'art. ').replace(/\.$/, '');
    case 'paragrafo':
      if (/^Parágrafo\s+único/i.test(label)) {
        return 'parágrafo único';
      }
      return label.replace(/\.$/, '');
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
    default:
      return label;
  }
}

function prepositionFor(instrumentCitationLabel: string): string {
  if (/^(Constituição|Lei|Emenda|Medida|Resolução|Proposta)\b/i.test(instrumentCitationLabel)) {
    return 'da';
  }
  if (/^(Decreto|Código|Ato|Regimento|Regulamento)\b/i.test(instrumentCitationLabel)) {
    return 'do';
  }
  return 'de';
}

export function renderBrazilianCitation(target: CitationTarget): string {
  if (target.provisionPath.length === 0) {
    return target.instrumentCitationLabel;
  }
  const pathText = target.provisionPath
    .map((segment) => normalizeSegment(segment.localKind, segment.label))
    .join(', ');
  return `${pathText} ${prepositionFor(target.instrumentCitationLabel)} ${target.instrumentCitationLabel}`;
}
