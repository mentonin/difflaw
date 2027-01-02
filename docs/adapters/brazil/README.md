# Brazilian legal-system adapter

- **Legal system:** Brazil (`br`)
- **Adapter ID:** `br`
- **Adapter version:** `0.1.0` (draft)
- **Status:** Draft mapping for the first vertical slice; not an implementation schema or legal advice
- **Last updated:** 2026-12-31
- **Initial profile:** federal sphere (`federal`), covering the 1988 federal Constitution and federal laws
- **Deferred profile:** state and municipal law, and pre-1988 historical coverage beyond what federal intake explicitly declares

This directory is the versioned **Legal-system adapter** documentation for Brazil.
It maps Brazilian legal vocabulary, structure, citations, identifiers, temporal and change doctrines, editorial policy, proposal vocabulary, comparison policies, and validation rules onto difflaw's legal-system-independent core.
It preserves original Portuguese terms, labels, and source wording alongside every mapping and records equivalence and scope caveats.
It does not redefine or replace core concepts defined in [`GLOSSARY.md`](../../../GLOSSARY.md) or [`docs/architecture.md`](../../architecture.md).

## Documents

- [`vocabulary.md`](vocabulary.md) — Brazilian legal vocabulary and instrument kinds, with mappings to core terms and equivalence/scope notes.
- [`structure-and-citations.md`](structure-and-citations.md) — local **Provision** kinds, allowed nesting, numbering and labels, citation grammar, rendering/parsing, and external identifiers.
- [`temporal-and-change.md`](temporal-and-change.md) — **Legal time**, **Declared temporal terms** and resolution rules, local change kinds, revocation doctrines, measures provisórias, reception, and lineage rules.
- [`editorial-and-corrections.md`](editorial-and-corrections.md) — **Editorial status** vocabulary and the **Official correction** policy for *retificação*, *republicação*, and related publication events.
- [`proposals-and-comparison.md`](proposals-and-comparison.md) — proposal kinds, stages and outcomes, **Enactment links**, and Brazilian **Comparison policies**.
- [`validation.md`](validation.md) — local validation rules, source-intake mapping, provenance requirements, assumptions, and open edge cases.

## Implementation notes (unreleased)

The current unreleased `br 0.1.0` implementation covers source-artefact classification (enacted DOU publications, official compiled/consolidated portal text, and official correction/republication classifications under `E-BR-R01`–`E-BR-R08`), fixture extraction with partial candidates for unresolved Commencement (`T-BR-R18`), deterministic Citation rendering and parsing (`S-BR-18`–`S-BR-31`), alias/range/annex-context resolution, retired historical Provision resolution with explicit stored Cessation evidence, date-only Query position expansion (`T-BR-09`), and intake validation findings (`V-BR-R01`–`R04`, `V-BR-R09`–`R11`, `V-BR-R17`, `V-BR-R21`, `V-BR-R24`).
Bare `--provision` references resolve against the explicitly selected Legal instrument under the context-resolution rule (`S-BR-33`), and source-declared aliases (for example `CS/2026` in the synthetic fixture capture manifest) are stored as provenance-bearing alias assertions.
Legal change records, full temporal resolution rules, proposals, Comparison policies, and coverage-gap declarations remain documented mappings not yet implemented in the running slice; correction classifications are recorded for later Legal change ingestion.

## Adapter contract

The adapter follows the boundary in ADR 0002, `docs/architecture.md`, and the core glossary.
It extends or maps to core concepts and never silently redefines them.
Every mapping, identifier assertion, classification, temporal resolution, and validation result is typed, scoped, versioned, provenance-bearing, and attached to this adapter version.
When a local need has no core equivalent, the local term or relation stays in this adapter documentation or as adapter-owned mapping data; it is not added to the core glossary.

## Versioning and provenance

Adapter version `0.1.0` is a self-contained mapping baseline for the first vertical slice.
Its normative sources are the Brazilian legal acts listed in the provenance basis below and the research note [`docs/research/brazilian-official-sources-and-ingestion.md`](../../research/brazilian-official-sources-and-ingestion.md).
The adapter version is the unit of change: any change to a mapping, resolution rule, citation grammar, comparison policy, or validation rule produces a new adapter version and records the changed rule IDs.
Every derived record, resolution, parse, and validation result must pin the adapter version and the individual rule IDs it used.
A newer legal act or source correction does not silently rewrite an older mapping or resolution; it produces new records and, when the rule itself changes, a new adapter version.
The date in this header is the mapping preparation date, not an assertion that the law is current after that date.

### Version history

| Adapter version | Date | Summary |
| --- | --- | --- |
| `0.1.0` | 2026-12-31 | Initial Brazilian federal adapter mapping for the first vertical slice: vocabulary, structure/citations, temporal/change doctrines, editorial/correction policy, proposal vocabulary, comparison policies, and validation. |

## Provenance basis

Sources were accessed on 2026-12-31 through official portals and the project research note.
Primary legal and standards sources used for this version:

- Constituição da República Federativa do Brasil de 1988, including the ADCT (arts. 59–69, especially art. 60 and art. 62 as amended by Emenda Constitucional nº 32/2001).
- Lei Complementar nº 95, de 26 de fevereiro de 1998, as amended by Lei Complementar nº 107, de 26 de abril de 2001 (structure of laws, numbering, vigência).
- Decreto nº 12.002, de 22 de abril de 2024 (elaboration, drafting, alteration, consolidation, vigência/vacatio, republicação, retificação).
- Decreto-Lei nº 4.657, de 4 de setembro de 1942 (LINDB), art. 1 and art. 2.
- Decreto nº 9.215, de 29 de novembro de 2017 (DOU publication regime).
- LexML Brasil, Parte 2 (LexML URN), Parte 3 (XML Schema), and Parte 6 (controlled vocabularies).
- Portal normas.leg.br documentation of URN, date/interval version selectors, and fragment selectors.
- difflaw research note `docs/research/brazilian-official-sources-and-ingestion.md`, which records the official-source hierarchy, formats, access limits, and ingestion recommendations.

## Scope and authority assumptions

These are versioned assumptions of adapter `br` `0.1.0`, not claims that the law can be understood only through them.
A source-backed record overrides an assumption when the source directly establishes a fact, and the override retains that provenance.

- **A1 — Federal initial profile.** The initial profile covers Brazilian federal law, starting with the 1988 Constitution and ADCT and then federal laws.
  State and municipal rules may use the same core mappings but are not declared covered until a later profile is versioned.
- **A2 — Official publication authority.** The certified DOU publication is the primary **Official source** for enacted federal text and publication facts.
  Planalto, normas.leg.br, LegIn updated texts, and Senado compiled editions are official-origin editorial compilations with explicit **Editorial status**, not enacted text and not sources of enacted **Legal changes**.
- **A3 — Exact source preservation.** Original Portuguese terms, source labels, and exact legal characters are preserved.
  Normalization is limited to identifier matching and to explicitly pinned **Comparison policies**; it never rewrites stored enacted content.
- **A4 — Labels are not identity.** Instrument numbers, dates, aliases, and provision labels are version-scoped **Citations** or external identifier assertions, never core identity.
- **A5 — Adapter-owned interpretation.** Temporal rules, correction classification, citation parsing/rendering, structure interpretation, proposal stage mapping, and validation are adapter-owned and pinned by rule ID and adapter version.
  The core never computes these rules.
- **A6 — Ambiguity stays visible.** Unknown, conditional, conflicting, partial, unverified, and editorial-source facts remain representable.
  The adapter does not silently pick a date, resolve a conflicting URN, infer revocation from absence, or turn a compilation annotation into a Legal change.
- **A7 — Calendar and boundaries.** Legal time uses the Gregorian calendar and Brazilian civil dates.
  Date-only values are interpreted in the Brasília time zone (`America/Sao_Paulo`); an instant is used only when a source supplies one.
  By default a date-only **Commencement** is in force from the start of that date and a date-only **Cessation** ends effect at the start of that date, giving a half-open interval `[Commencement, Cessation)`.
  Boundary assumptions are recorded on every **Resolved temporal assertion** and **Query position** expansion.
- **A8 — No judicial or doctrinal authority.** Court decisions, STF annotations, doctrinal commentary, and editorial "Vide" notes are outside the initial enacted-history profile unless a later adapter version explicitly declares a source and rule for them.
- **A9 — Not official publication or advice.** This adapter documents mapping rules only.
  difflaw remains not an official publisher, and derived readings, comparisons, temporal resolutions, and classifications are not legal advice or proof of legal validity.
- **A10 — Initial slice defers optional material.** Medida provisória conversion details, veto/override chronology, historical act types, compiled-text fallback, and proposal API details are represented only where these rules explicitly cover them and are otherwise marked deferred or uncertain rather than guessed.

## Ordinary and edge-case posture

The adapter defines ordinary rules for standard federal acts drafted under LC nº 95/1998 and Decreto nº 12.002/2024, and explicit fallback rules for historical, nonconforming, partial, ambiguous, or conflicting records.
A nonconforming source is preserved and flagged by local validation instead of being silently reshaped.
Ordinary and edge-case rules live in the topic documents and use rule prefixes `M-BR-` for mappings, `S-BR-` for structure/citations, `T-BR-` for temporal/change, `E-BR-` for editorial/corrections, `P-BR-` for proposals, `C-BR-` for comparison policies, and `V-BR-` for validation.
