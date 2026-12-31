# Brazilian validation and source intake mapping

- **Adapter:** `br` `0.1.0` (draft)
- **Last updated:** 2026-12-31
- **Part of:** [Brazilian legal-system adapter](README.md)
- **Rule prefix:** `V-BR-`

This document defines Brazilian adapter and source-conformance validation, source-intake mapping to core records, provenance requirements, assumptions, and known edge cases.
Core structural/logical validation remains distinct from adapter and source validation; this document supplies the Brazilian local checks.

## 1. Validation posture

- **V-BR-01 — Separate validation layers.** Report core structural/logical conformance separately from Brazilian adapter validation and source-artefact conformance.
  A record can be core-valid while carrying adapter warnings, incomplete provenance, or source uncertainty.
- **V-BR-02 — Validate, do not rewrite.** Local validation reports deviations, conflicts, and gaps with provenance.
  It never silently normalises structure, rewrites legal text, invents missing dates, or drops conflicting records.
- **V-BR-03 — Provenance on findings.** Each validation finding records rule ID, adapter version, record/artefact scope, severity, source provenance, and what evidence would resolve it.
- **V-BR-04 — Coverage is declared.** Validation against coverage checks declared Coverage scope, instruments, legal-time range, sources, known gaps, and non-conformant/incomplete records.
  A complete-looking list from one index is not proof of complete coverage.

## 2. Adapter and source validation rules

| Rule ID | Check | Required behaviour on failure |
| --- | --- | --- |
| `V-BR-R01` | Instrument local kind is in the adapter vocabulary or recorded as explicit unknown/source-local kind. | Preserve source heading/raw type; mark classification unresolved/uncertain if not evidenced; never infer kind solely from title/nickname. |
| `V-BR-R02` | Instrument citation label has type, number, and date as applicable, matching source epigraph/metadata. | Preserve raw label; flag missing/conflicting number/date; allow partial historical records with provenance. |
| `V-BR-R03` | Provision kind/parent/children conform to `structure-and-citations.md` ordinary nesting. | Preserve source structure; record kind deviation and use `unidade_generica` where needed; never silently reshape. |
| `V-BR-R04` | Sibling labels have no unexplained duplicates within the same scope/version; numbering gaps are allowed. | Report duplicate/ambiguity; keep all occurrences and structural paths; identity remains opaque and unique. |
| `V-BR-R05` | Numbering/label style matches applicable drafting convention (LC nº 95/1998 / Decreto nº 12.002/2024) for the period/act type. | Warn on nonconformance (ordinal/cardinal, suffix additions, paragraph único, item punctuation); preserve raw label; do not auto-correct. |
| `V-BR-R06` | Provision identity is opaque and not derived from label, path, text, or external ID; insertions mint new identity; deletion retires without reuse; renumber/move preserve identity. | Reject/mark identity derivation violations; never reuse retired identity; lineage only with source evidence. |
| `V-BR-R07` | Citation parsing/rendering round-trip is deterministic and preserves unresolved/ambiguous parts; raw citation text is preserved. | Record parse/render mismatch or ambiguity; retain raw text and unresolved Reference; never silently resolve to a target. |
| `V-BR-R08` | External identifier assertions are typed, scoped, versioned, provenance-bearing, and preserve conflicts/multiplicity. | Preserve assertion but mark incomplete/unverified/conflict; never promote identifier to identity or silently choose among conflicts. |
| `V-BR-R09` | Every Text version has explicit provenance (Official source identity, publication reference/artefact, capture/extraction metadata, raw source preserved) and Editorial status. | Flag missing/incomplete provenance; do not present as authority; keep editorial status distinct from legal effect. |
| `V-BR-R10` | Enacted Text versions originate from official published text, not from change-instruction synthesis or uncompiled/editorial-only sources. | Flag violation; preserve source as non-enacted/editorial record; derived materialization never becomes Text version. |
| `V-BR-R11` | Compiled/updated portal text is marked `official_compiled_text` and never treated as enacted text, Legal change, or legal-force proof. | Flag misclassification; preserve annotations as editorial markup; keep source caveats and scope. |
| `V-BR-R12` | Every Legal change has provenance: enacting instrument, instruction Provision Reference where applicable, Issuing body, Official source, target References with base context or unresolved marker, and local kind/qualifier. | Flag missing/incomplete fields; allow unresolved targets/changes with explicit state; never invent targets or provenance. |
| `V-BR-R13` | Change operations use the extensible generic vocabulary (`insert`, `delete/remove`, `replace`, `move`, `renumber`, `split`, `merge`, escape hatch) and remain optional intent; non-textual changes may have no operations. | Flag invalid operation payload; authoritative result remains Text version; record conflicts in favour of Text version with provenance. |
| `V-BR-R14` | Every Declared temporal term is preserved verbatim with provenance; every Resolved temporal assertion carries rule ID/version, inputs, assumptions, certainty/condition, resolution state, and provenance. | Flag missing declaration/resolution provenance; never let core compute; keep unresolved/multiple/conflicting resolutions. |
| `V-BR-R15` | Cessation/repeal is established only by explicit Legal change or Temporal assertion evidence; absence from partial/compiled source does not imply repeal. | Report unknown/not covered instead of repealed; reject inferences of Cessation from absent text, portal *Situação*, or index omission. |
| `V-BR-R16` | Tacit revocation, reception, consolidation lineage, splits/merges/successors, and judicial-effect assertions carry interpretive provenance, certainty/condition, and scope evidence. | Flag unsupported inference; preserve as uncertain/interpretive claim or lead, not an automatic legal fact. |
| `V-BR-R17` | Official correction/republication record links original and corrected artefacts, preserves both, and classifies under a pinned `E-BR-R` rule; original Text versions are not overwritten. | Flag overwrite/missing link/unclassified correction; keep both artefacts and unresolved classification where needed. |
| `V-BR-R18` | Proposal records use Proposal/Proposal-version/Proposed-change/Enactment-link primitives; lifecycle labels preserve raw source label plus mapped stage/outcome; no proposal record enters enacted history. | Flag proposal/enacted mixing; preserve unmapped status labels; require explicit Enactment link for enactment claims. |
| `V-BR-R19` | An Enactment link has official provenance and supports partial/altered/many-to-many/unmapped relations; it does not rewrite proposal history or force one-to-one conversion. | Flag unsupported/forced links; preserve unmapped proposed changes and alteration provenance. |
| `V-BR-R20` | Comparison policy is pinned by ID/version and adapter version; material differences are never silently erased; alignment uses identity/lineage, not label/text similarity. | Flag unpinned policy or unsupported alignment; report unresolved differences; inferred similarity remains a marked hint. |
| `V-BR-R21` | Source artefact capture preserves raw bytes and metadata (URL, retrieval time, edition/page/section, checksum/hash, authenticity/OCR notes, access warnings) and never overwrites earlier captures. | Flag missing capture metadata; require new capture/provenance record on portal update; keep older captures. |
| `V-BR-R22` | Certified DOU edition is primary authority over DOU XML/HTML or portal compilations; discrepancies are preserved, not averaged. | Flag XML/compiled-as-primary errors; record all provenances and conflicts; expose uncertainty in views. |
| `V-BR-R23` | Coverage declarations and gap records are explicit for instruments, legal-time range, sources, and incomplete/unconformant records. | Flag undeclared/overclaimed coverage; never report "all laws" or "no changes" from an index/compilation alone. |
| `V-BR-R24` | Adapter version and rule IDs are pinned on mappings, resolutions, citation parses/renders, comparison policies, and validation results. | Flag unpinned/reproducibility gaps; older mappings/resolutions remain attached to their original adapter version. |
| `V-BR-R25` | Editorial/legal-time metadata does not claim legal validity; derived materializations, hypothetical readings, and diffs are clearly marked derived and never become Text versions or law. | Flag mislabeling; expose derivation/assumptions/completeness and keep official-source provenance. |

## 3. Source-artefact to core-record intake mapping

The source-intake layer maps official artefacts into core records through this adapter; it never performs editorial consolidation.

| Source artefact / event | Core record mapping | Editorial/legal status and provenance notes |
| --- | --- | --- |
| Certified DOU publication of a new act | **Legal instrument** (new identity) + **Text version** (`publicacao_original_enacted`) + creation **Legal change** (`edicao_ato`) + temporal assertions | Primary enacted authority; retain certified PDF artefact, publication reference, checksum/signature verification, and raw extraction. |
| Certified DOU publication of an amending/revoking act | New **Legal instrument**/Text version for the amending act + one or more enacted **Legal changes** targeting existing law | Each change carries instruction Provision References, target References with base context/unresolved state, optional Change operations, and local change kind; do not synthesize target Text versions. |
| DOU XML or HTML edition | Extraction-assist artefact and provenance, not a substitute for certified publication | May support structured extraction; discrepancies with certified PDF resolve in favour of certified artefact; record XML/HTML provenance and any missing data dictionary caveat. |
| Official compilation (Planalto, normas.leg.br, LegIn updated text, Senado compiled) | Source artefact with `official_compiled_text` status; optional caveated fallback Text version only if explicitly declared | Not enacted text and not a Legal change; annotations are editorial leads; keep URL/retrieval/editorial status/scope caveats. |
| LegIn *Publicação Original* transcription or historical digitised text | Source artefact with transcription/digitisation status; Text version only with explicit editorial status and caveat | Record page/scan/OCR confidence and verification against official artefact where possible; not a certified facsimile by default. |
| Official *retificação* / *republicação* / *errata* | **Official correction** record linked to original/corrected artefacts; corrected **Text version**; optional **Legal change** per `E-BR` policy | Never overwrite original publication; pre-commencement corrections are non-legal corrections with vacância restart; post-commencement text changes default to Legal change. |
| Veto message, veto override, promulgation of vetoed provisions | Distinct source artefact + proposal life-cycle/veto provenance; resulting **Legal change** (`promulgacao_veto`) and/or Text version only as source evidence establishes | Preserve event chronology and separate publication references; do not flatten into a single compiled text. |
| Medida provisória publication and conversion proceedings | **Legal instrument**/Text version + creation change + MP temporal assertions; PLV as **Proposal** and conversion law as separate **Legal instrument** with **Enactment link** | MP is not a Proposal; conversion/loss-of-efficacy temporal rules remain conditional/provenance-bearing. |
| Official metadata/index (LegIn metadata, Senado API, Câmara open data, LexML) | External identifier assertions, discovery/coverage provenance, and cross-check leads | Not authority for text or effect; record query/URL/date/version and conflicts; absence is not proof of non-existence or repeal. |
| Proposition/process records (Câmara/Senado APIs, dossiers) | **Proposal**, **Proposal version**, **Proposed change**, lifecycle events, external proposal identifiers; **Enactment links** only where official enactment evidence exists | Never create enacted records from proposal data; draft texts remain in proposal timeline. |
| Third-party index/copy (for example Querido Diário) | Discovery/verification lead and source provenance only | Never sole authority for an authoritative record; record non-official status and extraction caveats. |
| Editorial/legal-time derived readings | **Point-in-time view**, **Derived materialization**, **Hypothetical reading**, **Diff**, **Change history** | Derived outputs pin inputs, adapter/rule versions, assumptions, coverage, conflicts; never become authoritative Text versions or law. |

## 4. Known gaps, deferred items, and edge-case handling in `0.1.0`

These are explicitly outside complete `0.1.0` rules; records touching them must be marked partial, unresolved, or not covered rather than guessed.

- **State and municipal law.** Each state and municipality has separate official sources and publication arrangements; this version declares only the federal profile. Common core mappings may be reused, but state/municipal source onboarding, gazettes, and local drafting conventions require a later adapter version/profile.
- **Pre-1988 historical coverage.** Historical act types, pre-electronic DOU captures, Coleção de Leis editions, OCR/transcription fidelity, and old drafting conventions require explicit artefact provenance and historical regime rules beyond the ordinary federal profile.
- **Constitutional amendment commencement without express clause.** Kept as multiple candidate resolved assertions under `T-BR-R10`; no single default is invented.
- **Measures provisórias before EC nº 32/2001.** Historical 30-day regime and re-editions are handled only with source evidence; detailed conversion/veto chronology remains an edge case and must not be flattened.
- **Tacit revocation and constitutional review effects.** Incompatibility/comprehensive-regulation conclusions and STF/ADI effects are not computed by difflaw; any official-source assertion is recorded with interpretive provenance and uncertainty, or deferred.
- **Compiled-text fallback.** Whether any official compilation may be ingested as a caveated fallback Text version for bootstrapping is permitted only by explicit ingestion/coverage decision; `0.1.0` does not treat it as enacted text and requires explicit editorial status/scope/completeness if ever used.
- **Proposal API mappings.** House-specific stage/outcome labels, proposal renumbering across houses, and PLV/MP process details vary by system and API version; unmapped labels and identifiers must remain raw with provenance until a versioned mapping is added.
- **International acts and treaty-equivalent constitutional acts.** Their Brazilian enactment/publication path and constitutional-equivalent status require source-specific rules before classification as ordinary Legal instruments.
- **Judicial decisions and annotations.** STF annotations, ADI decisions, and court-published texts are outside the enacted-history profile unless a later adapter version declares a source and rule for their legal effects.
- **Licensing/redistribution.** Source terms and attribution (for example Portal da Legislação notices, CC licences on compiled editions) are recorded per artefact; redistribution/legal review is a downstream operational decision, not legal authority.

## 5. Assumption and reproducibility checklist for source intake

Every ingested record or derived result should be reproducible from pinned inputs:

1. Adapter ID/version and all relevant rule IDs (`M-BR`, `S-BR`, `T-BR`, `E-BR`, `P-BR`, `C-BR`, `V-BR`).
2. Selected Legal instruments, Provisions/derived selection, Legal-time range, and query/scope context.
3. Official source identity, publisher/issuing body, publication reference, exact artefact as retrieved, and capture metadata.
4. Editorial status, scope/completeness, and all known gaps/conflicts.
5. Declared temporal terms, resolved temporal assertions, assumptions, rule versions, and resolution states.
6. Parser/normalizer/comparison policies and versions; raw source preserved.
7. For derived readings: explicit inputs, assumptions, applied/considered changes, sources, statuses, completeness, and uncertainty.
8. For Diffs: endpoint states/scopes, policy, alignment provenance, findings, and incompleteness/conflicts, never presented as authoritative law or "no changes" where coverage is incomplete.
