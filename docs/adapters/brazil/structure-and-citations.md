# Brazilian structure, numbering, citations, and identifiers

- **Adapter:** `br` `0.1.0` (draft)
- **Last updated:** 2026-12-31
- **Part of:** [Brazilian legal-system adapter](README.md)
- **Rule prefix:** `S-BR-`

This document defines Brazilian addressable **Provision** kinds, allowed nesting, numbering and labels, local **Citation** grammar and rendering/parsing, and external identifier mappings.
It maps onto core **Provision**, **Reference**, and **Citation** without turning local labels or identifiers into core identity.

## 1. Structure authority and posture

- **S-BR-01 — Drafting norms are guidance, not universal law.** LC nº 95/1998 (arts. 3, 4, 10, and related provisions), as amended by LC nº 107/2001, and Decreto nº 12.002/2024 (arts. 4, 12, 14, 73, and 74) define the ordinary federal drafting structure.
  They apply to different instrument universes and historical periods, so the adapter treats them as a conformance profile and not as a universal restriction on every Brazilian act.
- **S-BR-02 — Preserve source structure.** The adapter extracts the structure the official source actually presents.
  It does not insert missing levels, rewrite labels to match the drafting model, or merge nonconforming units.
- **S-BR-03 — Flexible fallback.** Where a historical or nonconforming act uses a unit outside the ordinary taxonomy, use the generic Provision kind `unidade_generica`, preserve the source label and role, and record a validation deviation.
- **S-BR-04 — Containers are Provisions too.** Structural grouping units (*parte*, *livro*, *título*, *capítulo*, *seção*, *subseção*, *anexo*, *apêndice*, *quadro*, and named disposições groupings) are Provisions with local structural kinds.
  They have identity like any other Provision; headings are version-scoped content or labels, not identity.
- **S-BR-05 — Content is not automatically a Provision.** *Caput* text, preamble text, ementa, epígrafe, closing/signature blocks, tables, footnotes, and inline text localities are content blocks or metadata unless the table below declares them addressable.
- **S-BR-06 — Anexos and apêndices are in the same ordered tree.** Main bodies, annexes, appendices, and tables attached to an instrument are top-level or nested Provisions in one ordered tree, not separate instrument bodies, unless an official source establishes a separate Legal instrument.
- **S-BR-07 — No core hierarchy rule.** The order and nesting rules below are local structure and validation constraints.
  They do not encode a legal-priority ranking between instruments or provisions.

## 2. Addressable Provision kinds

| Local kind | Portuguese label in source | Core mapping | Allowed parent(s) | Ordinary children | Numbering and label notes |
| --- | --- | --- | --- | --- | --- |
| `preambulo` | *Preâmbulo* | **Provision** (structural role) | Top level of instrument | Content blocks only | Usually unnumbered; optional and not present in every act. Preserve exact text and role. |
| `parte` | *Parte I*, *Parte Geral*, *Parte Especial*, *Parte 1ª* | **Provision** (container) | Top level or another `parte` if source allows | `livro`, `titulo`, `capitulo`, `secao`, `subsecao`, `disposicoes_*`, `artigo` | Ordinal/Roman or named as in source; may have *parte geral*/*parte especial* or ordinal named parts. |
| `livro` | *Livro I* | **Provision** (container) | `parte` or top level | `titulo`, `capitulo`, `secao`, `subsecao`, `artigo` | Roman numeral in ordinary drafting; preserve source label. |
| `titulo` | *Título I* | **Provision** (container) | `parte`, `livro`, or top level | `capitulo`, `secao`, `subsecao`, `artigo` | Roman numeral; preserve source label. |
| `capitulo` | *Capítulo I* | **Provision** (container) | `parte`, `livro`, `titulo`, or top level | `secao`, `subsecao`, `artigo`, `disposicoes_*` | Roman numeral; preserve source label. |
| `secao` | *Seção I* | **Provision** (container) | `parte`, `livro`, `titulo`, `capitulo` | `subsecao`, `artigo`, `disposicoes_*` | Roman numeral; preserve source label and heading. |
| `subsecao` | *Subseção I* | **Provision** (container) | `secao` | `artigo`, `disposicoes_*` | Roman numeral; preserve source label and heading. |
| `disposicoes_preliminares`, `disposicoes_gerais`, `disposicoes_finais`, `disposicoes_transitorias` | *Disposições preliminares/gerais/finais/transitórias* | **Provision** (container or role) | Top level or appropriate grouping container | `artigo` and ordinary child units | Usually unnumbered heading grouping; preserve exact wording and placement. |
| `artigo` | *Art. 1º*, *Art. 10.*, *Art. 5º-A* | **Provision** (basic normative unit) | Top level, grouping container, or annex local structure | Content (`caput`); `paragrafo`; `inciso` | Basic articulation unit. Ordinal 1º–9º, cardinal with period from 10. Added article uses prior number plus hyphen and uppercase letter suffix, for example `Art. 5º-A` / `Art. 10-A`. |
| `paragrafo` | *§ 1º*, *§ 10.*, *Parágrafo único.*, added suffix forms | **Provision** | `artigo` (and, where source supports, nested under another provision only if explicitly nonconforming) | Content; `inciso`; `alinea` only if source nonconforming or expressly nested | `§` plus ordinal 1º–9º, cardinal with period from 10; *Parágrafo único* has no number and is a distinct occurrence with the source label `Parágrafo único`. Added paragraphs preserve source suffix labels. |
| `inciso` | *I –*, *II –* | **Provision** | `artigo` or `paragrafo` (and source-supported nested parent) | Content; `alinea` | Uppercase Roman numerals. A source may show suffix additions; preserve exact label. |
| `alinea` | *a)*, *b)* | **Provision** | `inciso` | Content; `item` | Lowercase letter followed by closing parenthesis in text; citations say *alínea a*. Added/suffixed forms such as `e-B)` are preserved. |
| `item` | *1.*, *2.* | **Provision** | `alinea` | Content; `subitem` | Arabic numeral; ordinary Decreto nº 12.002/2024 style uses numeral followed by period; older sources may use `1)`; preserve source label. |
| `subitem` | *1.1.* or source form | **Provision** | `item` | Content only | Arabic numeral in ordinary drafting; locality is resolved by structural path because labels can repeat across levels. |
| `anexo` | *Anexo I*, *Anexo* | **Provision** (top-level part) | Top level of instrument (or nested if source attaches an annex to a part) | `titulo`, `capitulo`, `secao`, `subsecao`, `artigo`, `quadro`, `unidade_generica` | Label and numbering are local to the annex. Citations qualify the annex explicitly. |
| `apendice` | *Apêndice* | **Provision** (top-level part) | Top level of instrument | Same as `anexo` | Same local qualification rules as an annex. |
| `quadro` | *Quadro*, *Quadro comparativo* | **Provision** (structural/annex unit) | Top level, annex, or other source-supported container | Content blocks such as tables | Do not turn individual table cells into Provisions. Preserve table content as structured blocks. |
| `unidade_generica` | Any other source unit | **Provision** with preserved local label/role | Source-supported parent | Source-supported children | Nonconforming/historical fallback. Requires a validation deviation and provenance; never silently reinterpret as a standard kind. |

### Non-Provision content and metadata

- **S-BR-08 — Caput is an occurrence/content role, not a separate Provision.** The *caput* of an article is the article's main text block (or identified content block) inside the `artigo` Provision.
  It may be addressed in a **Citation** as `art. 5º, caput` and referenced through a core **Reference** locality, but it does not get an independent Provision identity.
  Where a citation needs to distinguish *caput* from paragraphs or incisos, the adapter renders and parses `caput` as a content-role qualifier.
- **S-BR-09 — Preliminary and closing matter.** *Epígrafe*, *ementa*, and *fecho*/signature/date blocks are preserved as version-scoped document metadata or content blocks with source provenance.
  *Preâmbulo* is declared addressable as the `preambulo` Provision; a source that lacks a preâmbulo simply has none.
  *Autoria* and *ordem de execução* are content/provenance of the preliminary part, not separate normative Provisions by default.
- **S-BR-10 — Tables, notes, and footnotes.** Tables are structured content blocks; table cells are not Provisions.
  Source footnotes and notes are content blocks or source notes with provenance, not Provisions unless a source-backed adapter extension later declares them addressable.
- **S-BR-11 — Editorial annotations are excluded.** Annotations such as `(Redação dada pela Lei ...)`, `(Incluído pela ...)`, `(Revogado ...)`, `(Vide ...)`, `(NR)`, and struck-through prior wording are editorial markup and provenance, not enacted content or Provisions.
  Raw source text containing them is preserved as source artefact provenance; enacted **Text versions** do not include them as legal content.

## 3. Allowed nesting and order

- **S-BR-12 — Ordinary container hierarchy.** The ordinary hierarchical direction is:
  `parte` → `livro` → `titulo` → `capitulo` → `secao` → `subsecao` → (`disposicoes_*`) → `artigo` → (`paragrafo` | `inciso`) → `alinea` → `item` → `subitem`.
  Any outer level may be omitted when the source omits it; a source may use only the levels it has.
- **S-BR-13 — Article branch rules.** Under Decreto nº 12.002/2024, an article unfolds into paragraphs or incisos, a paragraph unfolds into incisos, an inciso into alíneas, an alínea into itens, and an item into subitens.
  The adapter therefore allows `artigo` → `paragrafo` or `artigo` → `inciso`; `paragrafo` → `inciso`; `inciso` → `alinea`; `alinea` → `item`; `item` → `subitem`.
  LC nº 95/1998 and historical practice can differ; nonconforming nesting is preserved with a deviation and is not rewritten.
- **S-BR-14 — Sibling order is source order.** Provisions are ordered as the official source presents them.
  The adapter does not sort by label, infer missing numbers as deleted provisions, or reorder annexes.
- **S-BR-15 — Numbering gaps are allowed.** Gaps, duplicate-looking labels in different scopes, and added suffix labels are preserved.
  A missing number in a partial Text version is a coverage/structure fact, not evidence of deletion.
- **S-BR-16 — Renumbering is identity-preserving observation.** If a source genuinely renumbers a unit, the core default applies: the Provision identity continues and the version-scoped label change is an observation.
  No renumbering is inferred solely from label or text similarity.
  Ordinary Brazilian drafting generally forbids renumbering articles and paragraphs and uses suffix additions instead (Decreto nº 12.002/2024, art. 14, IV; LC nº 95/1998 drafting rules); deviations are flagged.

## 4. Numbering and label grammar

### 4.1 Instrument labels

- **S-BR-17 — Instrument citation label.** Ordinary federal instruments are cited by local type, sequential number, and date of enactment/promulgation, for example:
  - `Constituição da República Federativa do Brasil de 1988` (short: `CF/1988`, `CF88`, `Constituição Federal`);
  - `Emenda Constitucional nº 132, de 20 de dezembro de 2023` (short: `EC nº 132/2023`);
  - `Lei Complementar nº 95, de 26 de fevereiro de 1998` (short: `LC nº 95/1998`);
  - `Lei nº 8.078, de 11 de setembro de 1990` (short: `Lei nº 8.078/1990`);
  - `Decreto-Lei nº 4.657, de 4 de setembro de 1942` (short: `DL nº 4.657/1942`);
  - `Medida Provisória nº ...` (short: `MP nº .../...`);
  - `Decreto nº 12.002, de 22 de abril de 2024` (short: `Decreto nº 12.002/2024`).
- **S-BR-18 — Aliases are mapped names.** Nicknames and aliases such as *Lei de Acesso à Informação*, *LGPD*, *CF*, *CDC*, or *CLT* are provenance-bearing Citation aliases or external label assertions.
  They are not identity and may be ambiguous across time; the adapter records the scope and source of each alias.
- **S-BR-19 — Preserve published wording.** The adapter stores the source heading verbatim, including capitalization, ordinal markers, and abbreviations.
  Canonical rendering may use a normalized abbreviation set, while raw citation text is preserved on the Reference.

### 4.2 Provision labels

- **S-BR-20 — Article labels.** `Art.` singular / `Arts.` plural; ordinal marker `º` for articles 1 through 9 (`Art. 1º` … `Art. 9º`), cardinal plus period from 10 (`Art. 10.`).
  A suffix addition uses a hyphen and uppercase letter(s), for example `Art. 5º-A` or `Art. 10-A`.
- **S-BR-21 — Paragraph labels.** `§` for numbered paragraphs: ordinal 1º–9º (`§ 1º`) and cardinal with period from 10 (`§ 10.`).
  The sole paragraph is written out as `Parágrafo único.` and has no number; internally it is distinguished as the unique paragraph occurrence, not as paragraph 1.
  Added/suffixed paragraph forms preserve the source label.
- **S-BR-22 — Inciso labels.** Uppercase Roman numerals, conventionally followed by a dash/em dash in text (`I –`).
  Citations use the keyword `inciso` plus the Roman numeral: `inciso I`, `incisos I a III`.
- **S-BR-23 — Alínea labels.** Lowercase letters followed by a closing parenthesis in text (`a)`, `b)`).
  Citations use `alínea a`; ranges use `alíneas a a c`.
- **S-BR-24 — Item and subitem labels.** Arabic numerals, ordinarily with a period (`1.`) under Decreto nº 12.002/2024 or with `)` in older/nonconforming sources.
  Citations use `item 1` and `subitem 1`. Because labels can repeat at different levels, parsing/rendering uses structural context to disambiguate.
- **S-BR-25 — Label normalization for lookup.** Internal identifier matching may normalize diacritics, whitespace, dash variants, and ordinal/cardinal rendering only to the extent needed to match a label.
  Normalization never changes stored labels or exact legal content.

## 5. Local Citation grammar and rendering/parsing

### 5.1 Human-readable citation shapes

- **S-BR-26 — Instrument citation.** The supported instrument-citation family is:
  ```text
  instrument_citation :=
      "Constituição Federal" | "Constituição da República Federativa do Brasil de 1988" | "CF/1988" | "CF88"
    | type ["nº" | "n."] number ["," date_clause] ["(" alias ")"]
  type := "Lei Complementar" | "LC" | "Lei" | "Lei Delegada"
          | "Decreto-Lei" | "DL" | "Decreto" | "Medida Provisória" | "MP"
          | "Emenda Constitucional" | "EC" | "Emenda Constitucional de Revisão" | "ECR"
          | "Decreto Legislativo" | "Resolução"
  date_clause := "de" day "de" month_name "de" year
  ```
  The parser also accepts numeric dates `dd/mm/yyyy` and ISO `yyyy-mm-dd` with provenance recording the input form.
  `dd/mm/yyyy` is interpreted in Brazilian day/month/year order; ambiguous or invalid dates remain parse errors or unresolved.
  Short-year forms such as `/2023` and short forms such as `LC 95/1998` are accepted as shorthand and expand to the canonical full label when unambiguous.
- **S-BR-27 — Provision citation path.** Brazilian citation order puts the provision path before the instrument, often linked by `da`/`do`/`de`, and lists nested units in descending specificity separated by commas:
  ```text
  provision_citation :=
      [article] ["," [caput] ["," paragraph]]
                     ["," inciso]
                     ["," alinea]
                     ["," item]
                     ["," subitem]
      ["do" | "da" | "de"] instrument_citation
  article := ("art." | "artigo") ["nº"] article_label
  caput := "caput"
  paragraph := ("§" paragraph_label) | ("parágrafo único") | ("parágrafo" paragraph_label)
  inciso := "inciso" roman_label
  alinea := "alínea" letter_label
  item := "item" number
  subitem := "subitem" number
  ```
  The parser accepts the same components enclosed in the article phrase (for example `art. 5º, § 2º, inciso II, alínea a, da Lei nº 8.078/1990`) and accepts `caput do art. 5º`.
  Bare Roman numerals without `inciso` are accepted only where context makes the hierarchy unambiguous; otherwise they remain ambiguous.
- **S-BR-28 — Ranges and multiple targets.** Ranges are expressed with `a` or `a`/`até` forms, such as `arts. 5º a 7º`, `§§ 1º a 3º`, `incisos I a III`, `alíneas a a c`, or `itens 1 a 4`.
  Multiple cited units are separated by commas or semicolons where the source grammar is unambiguous.
  The adapter resolves these to core ordered-range or multi-target **References** relative to the cited version/time context; unresolved or ambiguous endpoints remain unresolved.
- **S-BR-29 — Context-qualified citations.** A citation may be qualified by annex/part, for example `art. 2º do Anexo I`, `art. 1º do ADCT`, or `art. 5º, § 2º, da Constituição Federal`.
  The parser stores these as qualifiers on the Reference rather than dropping them or forcing a global article lookup.
- **S-BR-30 — Canonical rendering.** Canonical human rendering follows the Brazilian convention of provision path followed by instrument citation, for example:
  `art. 5º, inciso II, da Lei nº 8.078, de 11 de setembro de 1990` and `art. 5º, § 2º, da Constituição Federal de 1988`.
  Canonical rendering is deterministic and versioned by the adapter; it never replaces the raw citation text, which remains on the Reference.
- **S-BR-31 — Parsing preserves uncertainty.** A parser returns structured targets plus parse provenance, unresolved parts, and ambiguity notes.
  It never invents a missing instrument from context unless an explicit context resolution rule and provenance are recorded; unresolved and ambiguous References remain valid core data.

### 5.2 Reference resolution and citation scope

- **S-BR-32 — Citations are version-scoped.** A label such as `art. 5º` resolves against a specific instrument identity, Text version, or Point-in-time view context.
  The same label may mean different content at different times or in different instruments; Citation is not identity.
- **S-BR-33 — Context resolution.** In an amending act's instruction, pronouns and bare references may target the instrument named in the instruction or the act itself.
  The adapter records the resolved context and rule; if the reference cannot be resolved from the source text and structured metadata, it stays unresolved.
- **S-BR-34 — Retired provisions remain referenceable.** A citation to a repealed or replaced provision can resolve to a retired historical Provision identity when context supports it; the Reference carries resolution status and time/version qualifiers.
- **S-BR-35 — Proposal citations are scoped to proposal versions.** References inside proposal text target proposal-version units or explicitly stated enacted base contexts; the adapter never silently resolves a proposal citation against current enacted law.
- **S-BR-36 — Editorial annotations are not citations.** `(Vide ...)` and tooltip/annotation links in compilations are editorial leads; they are not automatically parsed into enacted References or Legal changes.

## 6. External identifiers

- **S-BR-37 — Typed assertions only.** Every external identifier is a typed, scoped, versioned, provenance-bearing assertion attached to a Legal instrument, Provision, Text version, Legal change, or Proposal.
  It never becomes core identity and never replaces the raw source label.
- **S-BR-38 — Identifier assertion fields.** An identifier assertion records at least: scheme, value, target kind and identity, issuer/provider, source artefact and locator, retrieval/capture date, adapter rule/version, verification state (`verified`, `reported`, `conflict`, `unverified`), and optional validity/scope notes.
- **S-BR-39 — Multiple identifiers and conflicts.** One act may carry multiple LexML URNs, portal URLs, and database codes, and different sources may disagree.
  The adapter stores all assertions and surfaces conflicts; it does not average, overwrite, or silently choose one.

### 6.1 LexML URNs

- **S-BR-40 — LexML URN mapping.** LexML URNs such as `urn:lex:br:federal:constituicao:1988-10-05;1988`, `urn:lex:br:federal:lei:2011-11-18;12527`, and `urn:lex:br:federal:ato.disposicoes.constitucionais.transitorias:1988-10-05;1988` are mapped as external identifier assertions on the corresponding Legal instrument.
  LexML URN type tokens are mapped to local kinds as follows:

  | LexML token | Local kind(s) |
  | --- | --- |
  | `constituicao` | `constituicao` |
  | `ato.disposicoes.constitucionais.transitorias` | `ato_disposicoes_constitucionais_transitorias` |
  | `emenda.constitucional` | `emenda_constitucional` |
  | `lei.complementar` | `lei_complementar` |
  | `lei` | `lei_ordinaria` (verify source type; some historical mapping may vary) |
  | `lei.delegada` | `lei_delegada` |
  | `decreto.lei` | `decreto_lei` |
  | `medida.provisoria` | `medida_provisoria` |
  | `decreto` | `decreto` |
  | `decreto.legislativo` | `decreto_legislativo` |
  | `resolucao` | `resolucao` |
  | `portaria`, `instrucao.normativa` | corresponding local kind only when in declared coverage |

  LexML type tokens that do not have a confident local mapping remain raw and produce a validation warning.
- **S-BR-41 — LexML fragment mapping.** LexML fragment identifiers map to local structure kinds approximately as follows:

  | LexML fragment component | Local Provision kind/role | Caveat |
  | --- | --- | --- |
  | `artN` | `artigo` | Suffix numbers encode letters (for example `art12-2` corresponds to `Art. 12-B` in LexML's letter-as-number convention); preserve the original URN and parsed label mapping. |
  | `_cpt` | `caput` content role on `artigo` | Not a separate Provision identity; maps to an article content locality. |
  | `_parN` | `paragrafo` | `_par1u` / unique-paragraph conventions map to *parágrafo único*; verify source form. |
  | `_incN` | `inciso` | Roman/letter conversion rules apply. |
  | `_aliN` | `alinea` | Letters are encoded numerically in LexML; preserve original token. |
  | `_iteN` | `item` | Numeric. |
  | `_dpgN` | `unidade_generica` or closest source-declared kind if evidenced | Do not force into a standard kind when the schema uses generic dispositivo. |
  | `prt`, `liv`, `tit`, `cap`, `sec`, `sub`, `agh` | `parte`, `livro`, `titulo`, `capitulo`, `secao`, `subsecao`, grouping | Preserve original fragment and scope. |
  | `[id1,id2]`, comma-separated fragments | Core ordered range or multi-target Reference | Semantics follow LexML's documented fragment grammar; not a core identity. |

  LexML fragment mapping is lossy in both directions for some historical/nonconforming structures; the original fragment string is always preserved as provenance.
- **S-BR-42 — LexML version/view qualifiers.** URN forms with `@date`, `@[start,end]`, `~form`, `versao.original`, `inicio.vigencia`, `versao.vigente.em;date`, `multivigente`, and similar qualifiers are external reference/query hints from LexML providers.
  They are not core Text version identities or Point-in-time views and do not establish legal effect without source provenance.
  If a LexML version view disagrees with difflaw's derived reading, both provenances and the conflict are recorded.
- **S-BR-43 — DOU publication references.** A DOU reference records publication date, section, page, edition type (`ordinária`, `extra`, `suplemento`), and edition/artefact identity.
  It identifies a publication event and is attached as publication provenance to the relevant Text version/Legal change; it is not a durable cross-instrument identifier.
- **S-BR-44 — Portal and database identifiers.**
  Planalto URLs/file names, new Portal da Legislação identifiers, normas.leg.br URLs (which wrap LexML URNs), LegIn IDs, Senado codes, and Câmara proposition IDs are source-local identifier assertions with provenance and capture date.
  They may change across portal migrations and are not core identity.
- **S-BR-45 — No official per-provision persistent identifier.** No official per-provision persistent identity is assumed.
  difflaw's Provision identity is minted internally and opaque; it is never derived from Brazilian numbering, labels, paths, or LexML fragments.
  LexML fragment assertions, labels, and paths remain mappings/provenance attached to that opaque identity.
- **S-BR-46 — Identifier validation.** An identifier assertion with missing issuer, source, capture metadata, or conflicting targets is preserved but marked incomplete/unverified and reported by local validation; it is never silently dropped or promoted to identity.
