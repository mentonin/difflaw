import type {
  LegalSystemAdapter,
  SourceArtefactSnapshot,
  SourceClassification,
} from '@difflaw/adapter-contract';
import { renderBrazilianCitation } from './citations.js';
import {
  BRAZIL_ADAPTER_ID,
  BRAZIL_ADAPTER_VERSION,
  BRAZIL_CAPABILITIES,
  BRAZIL_RULE_IDS,
} from './constants.js';
import { ENACTED_EDITORIAL_STATUS, extractBrazilianTextVersion } from './extract.js';
import {
  matchesBrazilianInstrumentCitation,
  normalizeBrazilianProvisionLabel,
  parseBrazilianCitation,
} from './parse.js';
import { expandBrazilianQueryPosition } from './query-position.js';

export {
  BRAZIL_ADAPTER_ID,
  BRAZIL_ADAPTER_VERSION,
  BRAZIL_CAPABILITIES,
  BRAZIL_CITATION_RULE_IDS,
  BRAZIL_RULE_IDS,
  BRAZIL_TIME_ZONE,
  DATE_ONLY_BOUNDARY_RULE_ID,
} from './constants.js';
export { renderBrazilianCitation } from './citations.js';
export {
  matchesBrazilianInstrumentCitation,
  normalizeBrazilianProvisionLabel,
  parseBrazilianCitation,
} from './parse.js';
export { expandBrazilianQueryPosition } from './query-position.js';

function classifySourceArtefact(artefact: SourceArtefactSnapshot): SourceClassification {
  if (artefact.mediaType.toLowerCase() !== 'text/html') {
    return {
      recognised: false,
      editorialStatus: null,
      ruleIds: ['E-BR-02'],
      detail: `Unsupported media type for the Brazilian adapter: ${artefact.mediaType}`,
    };
  }
  let html: string;
  try {
    html = new TextDecoder('utf-8', { fatal: true }).decode(artefact.bytes);
  } catch {
    return {
      recognised: false,
      editorialStatus: null,
      ruleIds: ['E-BR-02'],
      detail: 'Source artefact is not valid UTF-8 HTML',
    };
  }
  const looksLikeDouAct =
    /class=["'][^"']*\btexto-dou\b[^"']*["']/i.test(html) &&
    /class=["'][^"']*\bidentifica\b[^"']*["']/i.test(html) &&
    /class=["'][^"']*\bpublicado-dou-data\b[^"']*["']/i.test(html);
  if (!looksLikeDouAct) {
    return {
      recognised: false,
      editorialStatus: null,
      ruleIds: ['E-BR-02'],
      detail: 'HTML artefact does not match the DOU act page structure',
    };
  }
  return {
    recognised: true,
    editorialStatus: ENACTED_EDITORIAL_STATUS,
    ruleIds: ['E-BR-02', 'E-BR-05'],
    detail: 'DOU HTML act page classified as original enacted publication.',
  };
}

export function createBrazilAdapter(): LegalSystemAdapter {
  return {
    manifest: {
      adapterId: BRAZIL_ADAPTER_ID,
      adapterVersion: BRAZIL_ADAPTER_VERSION,
      capabilities: [...BRAZIL_CAPABILITIES],
      ruleIds: [...BRAZIL_RULE_IDS],
    },
    classifySourceArtefact,
    extractTextVersion: extractBrazilianTextVersion,
    renderCitation: renderBrazilianCitation,
    parseCitation: parseBrazilianCitation,
    matchesInstrumentCitation: matchesBrazilianInstrumentCitation,
    normalizeProvisionLabel: normalizeBrazilianProvisionLabel,
    expandQueryPosition: expandBrazilianQueryPosition,
  };
}
