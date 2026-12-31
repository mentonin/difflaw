# Brazilian proposals and comparison policies

- **Adapter:** `br` `0.1.0` (draft)
- **Last updated:** 2026-12-31
- **Part of:** [Brazilian legal-system adapter](README.md)
- **Rule prefixes:** `P-BR-` (proposals) and `C-BR-` (comparison)

This document defines Brazilian proposal kinds, proposal-version and lifecycle vocabulary, **Enactment links**, and **Comparison policies**.
It maps onto core **Proposal**, **Proposal version**, **Proposed change**, **Enactment link**, **Hypothetical reading**, **Diff**, and **Comparison policy** without mixing proposals into enacted history.

## 1. Proposal kinds and identity

- **P-BR-01 — Proposal is pre-enactment only.** A Proposal is a pre-enactment legislative project with its own identity, immutable Proposal versions, and lifecycle.
  It is distinct from a Legal instrument; no proposal record is placed in enacted history.
- **P-BR-02 — Local proposal kinds.** Official proposition types map to core **Proposal** with adapter-local kind labels:

  | Local kind | Portuguese official type / common abbreviation | Core mapping | Scope/equivalence notes |
  | --- | --- | --- | --- |
  | `proposta_emenda_constitucional` | *Proposta de Emenda à Constituição* (PEC) | **Proposal** | Originates a potential Emenda Constitucional; its approval process is not enactment until the EC is promulgated and published. |
  | `projeto_lei` | *Projeto de Lei* (PL; *PLC*, *PLS* by house provenance) | **Proposal** | Ordinary-law proposal. House prefixes/renumbering are source identifiers/provenance, not core kinds. |
  | `projeto_lei_complementar` | *Projeto de Lei Complementar* (PLP) | **Proposal** | Complementary-law proposal. |
  | `projeto_lei_delegada` | *Projeto de Lei Delegada* (PLD) | **Proposal** | Related to congressional delegation under Constituição, art. 68; delegation resolution provenance recorded. |
  | `projeto_lei_conversao` | *Projeto de Lei de Conversão* (PLV) | **Proposal** | Conversion proposal arising from a medida provisória. The MP is an existing Legal instrument, not a Proposal; link PLV provenance to the MP. |
  | `projeto_decreto_legislativo` | *Projeto de Decreto Legislativo* (PDL) | **Proposal** | Congressional decree proposal; approval/enactment produces a Decreto Legislativo instrument, not presidential sanction. |
  | `projeto_resolucao` | *Projeto de Resolução* (PR/PRS/PRN depending house) | **Proposal** | Congressional resolution proposal; house-specific prefixes are provenance. |
  | `proposta_iniciativa_popular` | *Projeto de Lei de Iniciativa Popular* | **Proposal** with local kind `projeto_lei` and initiative provenance | Popular-initiative provenance is recorded separately; it does not create a new core type. |
  | `anteprojeto` / draft not formally presented | Not a Proposal unless evidence of formal presentation exists | Source document/provenance only | Do not promote drafts or internal texts to Proposals without official presentation evidence. |
  | `medida_provisoria` | *Medida Provisória* (MP/MPV) | **Legal instrument**, not a Proposal | Despite legislative-process records treating MPs as propositions, an MP is issued law with force of law. Its congressional process and conversion proposals are separate; see [`temporal-and-change.md`](temporal-and-change.md). |

- **P-BR-03 — Durable Proposal identity across houses.** House systems assign local proposition numbers and may renumber when a proposal moves between Câmara and Senado.
  The adapter treats a legislative project across houses as the same core Proposal when official process/provenance evidence supports the link, recording each house-local identifier and version as provenance.
  If evidence of a link is missing, keep separate Proposals with explicit related provenance rather than merging them by title/number similarity.
- **P-BR-04 — External proposal identifiers.** Official proposition IDs, house codes, process numbers, and API identifiers are external identifier assertions on the Proposal/Proposal version with provenance and capture date; they are not core identity.
- **P-BR-05 — Proposal versions are immutable.** Each published proposal text state (original text, *substitutivo*, *emenda*, *parecer* text where it is a proposed version, final redaction, etc.) maps to an immutable **Proposal version** with its own source artefact, date, authorship/provenance, scope, and completeness.
  A chamber workflow step is not itself a new Proposal version unless it introduces a new text state; one text state may be associated with multiple lifecycle events.
- **P-BR-06 — Proposed text uses the shared content model.** Proposed content uses the presentation-neutral structured content model with addressable units scoped to that Proposal version.
  Durable Provision identity and Provision lineage begin only in an enacted Legal instrument; proposal unit identities never become enacted Provision identities by continuation.
- **P-BR-07 — Proposed changes.** Proposed changes in proposal text (for example *altera*, *acrescenta*, *revoga*, *renumera*) use the generic **Proposed change** shape with targets against an explicitly stated base context, optional generic **Change operations**, and proposed text.
  If the source does not state a resolvable base target or version, targets remain unresolved/partial; do not infer a base from current enacted law.
  A Proposed change never creates or mutates enacted Text versions or Legal changes.
- **P-BR-08 — Hypothetical readings.** Proposal impact/evolution comparisons use a clearly marked **Hypothetical reading** or **Diff**; "as if enacted" material is never a Text version, Point-in-time view, or forked enacted history.

## 2. Proposal lifecycle stage and outcome vocabulary

- **P-BR-09 — Stages and outcomes are adapter-owned labels.** Legislative houses use differing process labels that change over time.
  The adapter preserves the raw source status/stage label and maps it to a local stage or outcome only when the meaning is evidenced; unmapped labels remain raw with a validation note, not forced.
- **P-BR-10 — Lifecycle events are provenance-bearing.** Each transition/event records source, date/time if given, house/body, raw label, mapped stage/outcome, provenance, and optional Proposal version link.
  Approval is a proposal-side event, distinct from enactment, sanction, promulgation, and publication.
- **P-BR-11 — Local stage vocabulary.** Ordinary local stages are:

  | Local stage | Common source wording / sense | Notes |
  | --- | --- | --- |
  | `apresentada` | *Apresentada*, *Protocolada* | Proposal formally presented and identified. |
  | `em_tramitacao` | *Em tramitação*, *Em andamento* | Generic active processing; may be combined with more specific stage evidence. |
  | `em_comissao` | *Em comissão*, *Aguardando parecer*, *Distribuída* | Committee analysis; preserve committee and rapporteur provenance where available. |
  | `aprovada_comissao` | *Aprovada na comissão*, *Aprovado o parecer* | Proposal-side committee approval. |
  | `pronta_para_pauta` | *Pronta para pauta* | Ready for plenary/next deliberation; exact house meaning preserved as raw label. |
  | `aprovada_plenario` | *Aprovada em plenário* | Approval in one plenary; house context required. |
  | `remetida_outra_casa` | *Remetida ao Senado/Câmara* | Still same Proposal where provenance links; record receiving house and local identifier. |
  | `aprovada_casa_revisora` | *Aprovada na casa revisora* | Final congressional approval subject to enactment steps where applicable. |
  | `aguardando_sancao` | *Aguardando sanção*, *À sanção* | Awaiting executive sanction/veto; not yet enacted. |
  | `sancionada` | *Sancionada* | Sanction event may be a lifecycle event; it does not alone replace the Legal instrument/Enactment link records. |
  | `vetada` / `veto_parcial` / `veto_total` | *Vetada*, *Veto parcial*, *Veto total* | Veto event with separate veto message artefact provenance; not a Legal change by itself. |
  | `promulgada` | *Promulgada* | For instruments/procedures where promulgation is part of enactment. |
  | `publicada` | *Publicada* | Publication event; still require Official source and enacted record provenance. |
  | `convertida_em_norma` | *Transformada em norma jurídica*, *Convertida em lei* | Mapping from proposal outcome to enacted law; must be backed by an explicit **Enactment link** and source artefacts. |
  | `encerrada_sem_norma` | *Arquivada*, *Rejeitada*, *Prejudicada*, *Retirada* | Terminal without enactment; use the outcome vocabulary for the specific outcome. |

- **P-BR-12 — Local outcome vocabulary.** Outcomes record a decision/terminal result where the source supports it:

  | Local outcome | Common source wording | Notes |
  | --- | --- | --- |
  | `aprovada` | *Aprovada* | Approval at a house/committee/plenary level; scope recorded. |
  | `rejeitada` | *Rejeitada* | Rejection at the evidenced level. |
  | `arquivada` | *Arquivada* | Archival/termination per process rules; recording it does not imply legal effects beyond process. |
  | `prejudicada` | *Prejudicada* | Loss of object/process prejudice; source reason preserved. |
  | `retirada` | *Retirada pelo autor* | Withdrawal by author; source provenance. |
  | `veto_parcial` / `veto_total` | *Veto parcial* / *Veto total* | Presidential veto outcome; vetoed text status must remain explicit. |
  | `veto_derrubado` | *Veto derrubado* / *Rejeitado o veto* | Congressional override; separate event and resulting promulgation/publication provenance. |
  | `sancionada` / `promulgada` | *Sancionada* / *Promulgada* | Enactment-process events; not a substitute for the Legal instrument and Enactment link. |
  | `transformada_em_norma` / `convertida` | *Transformada em norma jurídica*, *Convertida em lei* | Process outcome only; legal enactment is established by the resulting instrument/publication and explicit Enactment link. |
  | `sem_efeito_ou_encerrada` | Other closure wording | Preserve raw wording; map only if evidenced. |

- **P-BR-13 — Lifecycle events are not Legal changes.** Proposal approval, veto, archive, or conversion outcome does not itself alter enacted law.
  Enacted effects require source-backed Legal instruments/changes in enacted history.
- **P-BR-14 — Withdrawal/re-presentation edge cases.** A withdrawn and re-presented proposal is a distinct Proposal unless official process evidence links it; a renumbered/continued proposal follows `P-BR-03`.
  An amended/substituted proposal text is a new Proposal version, not an edit of an earlier version.

## 3. Enactment links

- **P-BR-15 — Explicit links only.** An **Enactment link** connects enacted Legal instruments and/or Legal changes to the originating Proposal version (and optionally individual Proposed changes) with provenance from official records.
  Links are never inferred from matching titles, numbers, or wording alone.
- **P-BR-16 — No conversion or forced one-to-one mapping.** Approval/enactment may be partial, altered, many-to-one, one-to-many, or unmapped; links record this without converting the Proposal in place or rewriting proposal history.
  Where a proposal was altered during enactment, link the Proposal version and record the alteration provenance; unmapped proposed changes remain unmapped.
- **P-BR-17 — Conversion law and MP.** For a medida provisória conversion, link the conversion Legal instrument and resulting changes to the conversion Proposal version(s) (for example a PLV) and to the originating MP's provenance; the MP remains a separate Legal instrument and the conversion law is not a modified MP record.
- **P-BR-18 — Vetoed provisions.** A link may record that a proposed provision was vetoed or not enacted; the vetoed provision is not turned into an enacted change unless a later override/promulgation is source-backed.
- **P-BR-19 — Proposal history remains immutable and separate.** Enacted history remains authoritative; proposal versions and lifecycle stay immutable in the proposal timeline even after an Enactment link is added.

## 4. Comparison policies

Core comparison semantics and alignment by Provision identity/lineage are unchanged.
The Brazilian adapter declares the following presentation-normalization policies; each Diff pins policy ID, adapter version, and assumptions.

- **C-BR-01 — Default legal-text comparison policy.** For enacted legal text and proposal text, the default comparison-only normalization is:
  - Unicode NFC normalization of combining sequences for comparison;
  - line-ending normalization to LF;
  - non-breaking space treated as a space for display wrapping only where it is not legally meaningful;
  - collapse runs of spaces/tabs and trim trailing/leading whitespace per content block;
  - ignore source line wrapping and page/column artefacts when the extractor marks them as presentation;
  - do not normalize legal punctuation, numbering, capitalization, abbreviations, or spelling;
  - do not erase differences in quoted text, footnote markers, or wording.
  Stored content retains exact source characters; normalization exists only in the pinned comparison computation and is reported.
- **C-BR-02 — Enacted versus editorial text.** Compiled-source annotation patterns (`(Redação dada pela ...)`, `(Incluído pela ...)`, `(Revogado ...)`, `(Vide ...)`, `(NR)`, thematic indexes, struck-through prior wording) are editorial markup and may be excluded under a pinned policy before comparing editorial source text with enacted content.
  They are never excluded from enacted DOU text unless the same annotation is proven to be a drafting marker; exclusion always records what was removed and why.
- **C-BR-03 — `(NR)` drafting marker.** The `(NR)` marker indicates new wording under Brazilian drafting rules and is not part of the normative command.
  A pinned comparison policy may ignore `(NR)` as a drafting marker while preserving it in stored source text; a difference solely in `(NR)` is a provenance/annotation finding, not an unreported material text change.
- **C-BR-04 — Historical orthography and spelling.** The adapter does not normalize historical orthography, accents, or spelling reforms to modern Portuguese by default.
  Any optional orthographic presentation policy must be separately versioned and pinned; material differences remain visible.
- **C-BR-05 — PDF/OCR extraction noise.** Dehyphenation across line breaks, page headers/footers, line numbers, and scan artefacts may be normalized only where extractor provenance marks them as presentation artefacts and without changing words.
  OCR uncertainty remains recorded; never silently correct a legal word or number.
- **C-BR-06 — Labels, numbering, and structural findings.** Provision labels are rendered from stored version-scoped labels without parsing numbering grammar for identity; renumbering/label changes are structural observations under core identity/lineage rules.
  Similarity of labels or text may appear only as a marked inferred hint and never creates identity or lineage.
- **C-BR-07 — Proposal and hypothetical comparisons.** Comparisons of Proposal versions, Hypothetical readings, or proposal impact use the same policy frame and remain clearly marked as non-enacted, derived comparisons.
  Proposal-vs-enacted diffs never imply enactment or produce a Legal change.
- **C-BR-08 — Scope and completeness in Diffs.** Every Diff surfaces input states/scopes, policy ID/version, editorial statuses, sources, assumptions, completeness, conflicts, and unresolved alignment.
  Incomplete coverage or missing source artefacts are reported as unknown/not covered, never as "no changes".
- **C-BR-09 — Material differences are never suppressed.** If a policy cannot determine whether a whitespace/formatting difference is presentation-only, it preserves the difference and reports it.
  A policy change requires a new policy/adapter version and is pinned on future Diffs.
- **C-BR-10 — Change history is not a Diff.** A chronological selection of Legal changes and Provision lineage is a separate derived Change history view with provenance; it is not produced by or confused with a two-sided Diff.
