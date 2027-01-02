import { deepFreeze, requireNonEmptyString } from './immutability.js';
import {
  createLegalInstrumentId,
  createProvisionId,
  createTextVersionId,
  type LegalInstrumentId,
  type ProvisionId,
  type TextVersionId,
} from './ids.js';
import type { Provenance } from './provenance.js';
import type { TemporalAssertion } from './time.js';

export interface HeadingBlock {
  readonly kind: 'heading';
  readonly text: string;
}

export interface ParagraphBlock {
  readonly kind: 'paragraph';
  readonly text: string;
}

export interface QuoteBlock {
  readonly kind: 'quote';
  readonly text: string;
}

export interface TableBlock {
  readonly kind: 'table';
  readonly rows: ReadonlyArray<ReadonlyArray<string>>;
}

export interface NoteBlock {
  readonly kind: 'note';
  readonly text: string;
}

export type ContentBlock = HeadingBlock | ParagraphBlock | QuoteBlock | TableBlock | NoteBlock;

export function createHeadingBlock(text: string): HeadingBlock {
  return deepFreeze({ kind: 'heading', text });
}

export function createParagraphBlock(text: string): ParagraphBlock {
  return deepFreeze({ kind: 'paragraph', text });
}

export function createQuoteBlock(text: string): QuoteBlock {
  return deepFreeze({ kind: 'quote', text });
}

export function createTableBlock(rows: ReadonlyArray<ReadonlyArray<string>>): TableBlock {
  return deepFreeze({ kind: 'table', rows: rows.map((row) => [...row]) });
}

export function createNoteBlock(text: string): NoteBlock {
  return deepFreeze({ kind: 'note', text });
}

export interface Provision {
  readonly id: ProvisionId;
  readonly localKind: string;
  readonly label: string;
  readonly blocks: ReadonlyArray<ContentBlock>;
  readonly children: ReadonlyArray<Provision>;
  readonly temporalAssertions: ReadonlyArray<TemporalAssertion>;
}

export function createProvision(input: {
  readonly id: ProvisionId;
  readonly localKind: string;
  readonly label: string;
  readonly blocks: ReadonlyArray<ContentBlock>;
  readonly children: ReadonlyArray<Provision>;
  readonly temporalAssertions?: ReadonlyArray<TemporalAssertion>;
}): Provision {
  return deepFreeze({
    id: createProvisionId(input.id),
    localKind: requireNonEmptyString(input.localKind, 'localKind'),
    label: requireNonEmptyString(input.label, 'label'),
    blocks: [...input.blocks],
    children: [...input.children],
    temporalAssertions: [...(input.temporalAssertions ?? [])],
  });
}

export interface CitationAliasAssertion {
  readonly alias: string;
  readonly provenance: Provenance;
}

export function createCitationAliasAssertion(input: {
  readonly alias: string;
  readonly provenance: Provenance;
}): CitationAliasAssertion {
  return deepFreeze({
    alias: requireNonEmptyString(input.alias, 'alias'),
    provenance: input.provenance,
  });
}

export interface LegalInstrument {
  readonly id: LegalInstrumentId;
  readonly localKind: string;
  readonly citationLabel: string;
  readonly summary: string | null;
  readonly aliases: ReadonlyArray<CitationAliasAssertion>;
  readonly provenance: Provenance;
}

export function createLegalInstrument(input: {
  readonly id: LegalInstrumentId;
  readonly localKind: string;
  readonly citationLabel: string;
  readonly summary?: string | null;
  readonly aliases?: ReadonlyArray<CitationAliasAssertion>;
  readonly provenance: Provenance;
}): LegalInstrument {
  return deepFreeze({
    id: createLegalInstrumentId(input.id),
    localKind: requireNonEmptyString(input.localKind, 'localKind'),
    citationLabel: requireNonEmptyString(input.citationLabel, 'citationLabel'),
    summary: input.summary ?? null,
    aliases: [...(input.aliases ?? [])].map((alias) => createCitationAliasAssertion(alias)),
    provenance: input.provenance,
  });
}

export interface EditorialStatus {
  readonly localStatus: string;
  readonly coreStatus: string;
  readonly sourceLabel: string;
}

export function createEditorialStatus(input: {
  readonly localStatus: string;
  readonly coreStatus: string;
  readonly sourceLabel: string;
}): EditorialStatus {
  return deepFreeze({
    localStatus: requireNonEmptyString(input.localStatus, 'localStatus'),
    coreStatus: requireNonEmptyString(input.coreStatus, 'coreStatus'),
    sourceLabel: requireNonEmptyString(input.sourceLabel, 'sourceLabel'),
  });
}

export type TextVersionScope =
  | { readonly kind: 'whole-instrument' }
  | { readonly kind: 'bounded'; readonly description: string };

export interface TextVersion {
  readonly id: TextVersionId;
  readonly legalInstrumentId: LegalInstrumentId;
  readonly editorialStatus: EditorialStatus;
  readonly scope: TextVersionScope;
  readonly provisions: ReadonlyArray<Provision>;
  readonly temporalAssertions: ReadonlyArray<TemporalAssertion>;
  readonly provenance: Provenance;
}

function collectProvisionIds(provisions: ReadonlyArray<Provision>, seen: Set<string>): void {
  for (const provision of provisions) {
    if (seen.has(provision.id)) {
      throw new Error(
        `Provision identity occurs more than once in Text version tree: ${provision.id}`,
      );
    }
    seen.add(provision.id);
    collectProvisionIds(provision.children, seen);
  }
}

export function createTextVersion(input: {
  readonly id: TextVersionId;
  readonly legalInstrumentId: LegalInstrumentId;
  readonly editorialStatus: EditorialStatus;
  readonly scope?: TextVersionScope;
  readonly provisions: ReadonlyArray<Provision>;
  readonly temporalAssertions: ReadonlyArray<TemporalAssertion>;
  readonly provenance: Provenance;
}): TextVersion {
  const seen = new Set<string>();
  collectProvisionIds(input.provisions, seen);
  return deepFreeze({
    id: createTextVersionId(input.id),
    legalInstrumentId: createLegalInstrumentId(input.legalInstrumentId),
    editorialStatus: input.editorialStatus,
    scope: input.scope ?? { kind: 'whole-instrument' },
    provisions: [...input.provisions],
    temporalAssertions: [...input.temporalAssertions],
    provenance: input.provenance,
  });
}
