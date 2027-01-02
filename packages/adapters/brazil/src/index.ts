import type {
  CandidateValidationInput,
  LegalSystemAdapter,
  SourceArtefactSnapshot,
  SourceClassificationContext,
} from '@difflaw/adapter-contract';
import { classifyBrazilianSourceArtefact } from './classify.js';
import { renderBrazilianCitation } from './citations.js';
import {
  BRAZIL_ADAPTER_ID,
  BRAZIL_ADAPTER_VERSION,
  BRAZIL_CAPABILITIES,
  BRAZIL_RULE_IDS,
} from './constants.js';
import { extractBrazilianTextVersion } from './extract.js';
import {
  matchesBrazilianInstrumentCitation,
  normalizeBrazilianProvisionLabel,
  parseBrazilianCitation,
} from './parse.js';
import { expandBrazilianQueryPosition } from './query-position.js';
import { validateBrazilianCandidate } from './validate.js';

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
export { classifyBrazilianSourceArtefact } from './classify.js';
export {
  COMPILED_EDITORIAL_STATUS,
  CONSOLIDATED_EDITORIAL_STATUS,
  ENACTED_EDITORIAL_STATUS,
  editorialStatusForCorrectionKind,
} from './editorial.js';
export {
  matchesBrazilianInstrumentCitation,
  normalizeBrazilianProvisionLabel,
  parseBrazilianCitation,
} from './parse.js';
export { expandBrazilianQueryPosition } from './query-position.js';
export { validateBrazilianCandidate } from './validate.js';

export function createBrazilAdapter(): LegalSystemAdapter {
  return {
    manifest: {
      adapterId: BRAZIL_ADAPTER_ID,
      adapterVersion: BRAZIL_ADAPTER_VERSION,
      capabilities: [...BRAZIL_CAPABILITIES],
      ruleIds: [...BRAZIL_RULE_IDS],
    },
    classifySourceArtefact(
      artefact: SourceArtefactSnapshot,
      context: SourceClassificationContext = {},
    ) {
      return classifyBrazilianSourceArtefact(artefact, context);
    },
    extractTextVersion: extractBrazilianTextVersion,
    validateCandidate: (input: CandidateValidationInput) => validateBrazilianCandidate(input),
    renderCitation: renderBrazilianCitation,
    parseCitation: parseBrazilianCitation,
    matchesInstrumentCitation: matchesBrazilianInstrumentCitation,
    normalizeProvisionLabel: normalizeBrazilianProvisionLabel,
    expandQueryPosition: expandBrazilianQueryPosition,
  };
}
