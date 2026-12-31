# Editorial status and official corrections

- **Adapter:** `br` `0.1.0` (draft)
- **Last updated:** 2026-12-31
- **Part of:** [Brazilian legal-system adapter](README.md)
- **Rule prefix:** `E-BR-`

This document defines the Brazilian **Editorial status** vocabulary and the **Official correction** policy for *retificação*, *republicação*, *errata*, and related publication events.
It records how source artefacts map to core **Text versions**, **Legal changes**, and provenance, without editing or overwriting history.

## 1. Editorial status vocabulary

**Editorial status** classifies how a Text version or source artefact is published; it does not assert legal effect.
Source labels are preserved verbatim alongside the adapter classification, and every classification carries source/artefact provenance.

| Local editorial status | Preserved source labels / examples | Core Editorial status mapping | Meaning and scope notes |
| --- | --- | --- | --- |
| `publicacao_original_enacted` | *Publicação Original*, *Texto - Publicação Original*, original DOU act publication | Enacted text (`enacted_text`) | The act text as officially published in the certified DOU (or official historical collection within declared scope). Primary authority for an enacted Text version. Not a compiled text. |
| `texto_republicado_enacted` | *Republicação*, *Republicado* (when it is the official publication of the act/correction) | Official corrected/republished text or enacted text as classified by correction policy | Preserve whether the republication is correcting a publication error or issuing a new act publication. Never label as merely compiled. |
| `texto_retificado_oficial` | *Retificação*, *Retificado*, *Errata oficial* | Official correction (`official_correction`) or corrected Text version as classified by policy | Correction artefact linked to the original publication and affected Text version(s); classification as non-legal correction vs Legal change follows section 2. |
| `texto_compilado` | *Texto Compilado*, *Texto Atualizado*, *Compilação*, *Norma Atualizada*, *Texto Consolidado* (editorial usage) | Official compiled/consolidated text (`official_compiled_text`) | Official-origin editorial product gathering amendments, annotations, or updated presentation. Not enacted text; not a Legal change; not proof of current legal force. |
| `texto_consolidado_editorial` | Editorial *texto consolidado* without an enacted consolidation law | Official compiled/consolidated text with explicit caveats | Distinguish from enacted *consolidação* under LC nº 95/1998, art. 13. Preserve source term and label; do not treat as enacted consolidation. |
| `texto_consolidado_por_lei` | Enacted consolidation law under LC nº 95/1998, art. 13 | Not an Editorial status on a compiled portal text; record the consolidation law as an enacted **Legal instrument** / **Legal change** family `consolidacao` | The resulting consolidated diploma is ordinary enacted law; it is not difflaw editorial consolidation. |
| `texto_digitalizado_historico` | *Texto Digitalizado*, historical Coleção de Leis do Brasil scan/transcription | Official historical collection artefact (`digitised_historical_text` or facsimile distinction with provenance) | Record edition, page, scan quality, OCR confidence, and whether text came from OCR or transcription. OCR uncertainty is preserved, not silently corrected. |
| `transcricao_legin` | LegIn *Texto - Publicação Original* or transcription | Official metadata/transcription artefact with explicit transcription status | Useful provenance bridge; not automatically a certified DOU facsimile. A Text version built from it carries explicit caveat unless verified against the official artefact. |
| `metadado_editorial` | *Situação*, *Vide Normas*, annotations such as `(Vide ...)`, `(Redação dada ...)`, `(Incluído ...)`, `(Revogado ...)` | Not a Text version editorial status; editorial/source metadata and provenance | Never enters enacted legal content and never establishes Legal effect. |

### Editorial status rules

- **E-BR-01 — Status is not legal effect.** Editorial status never implies in-force, revoked, or valid status.
  Conversely, a legal effect (Commencement/Cessation) is not inferred from a portal label such as *Situação: Revogada* or *Não consta revogação expressa*.
- **E-BR-02 — Source role is recorded.** Each artefact records its source role: official publication (DOU/Imprensa Nacional), official historical collection, official compilation/portal, official metadata/index, or third-party index.
  Classification is based on artefact evidence, not hostname alone.
- **E-BR-03 — Compiled text is never silently enacted.** Planalto, normas.leg.br, Câmara *Texto Atualizado*, and Senado compiled editions are official-origin editorial compilations.
  They may be used for discovery, identifier mapping, cross-checking, or a clearly caveated fallback only if explicitly ingested with compiled status, provenance, scope, and completeness caveats; they are never Legal changes and never replace the certified DOU.
- **E-BR-04 — Source annotations are stripped from enacted content.** Annotations such as `(Redação dada pela ...)`, `(Incluído pela ...)`, `(Revogado ...)`, `(Vide ...)`, `(NR)`, struck-through prior text, and thematic indexes are preserved only as source provenance/editorial markup, not as enacted legal text.
- **E-BR-05 — Enacted Text versions need explicit provenance.** Every enacted Text version records the Official source identity, issuing body, publication reference, retrieved artefact, capture/extraction metadata, raw source preservation, adapter/parser/normalisation rule versions, editorial status, scope/completeness, and links to instrument/provisions/changes.
- **E-BR-06 — Missing or conflicting sources stay representable.** Multiple conflicting sources, partial artefacts, OCR defects, and gaps are recorded with all provenances; absence from a source is unknown/incomplete, never repeal or "no change".

## 2. Official correction policy

Brazilian official publications distinguish *republicação* (published text did not correspond to the signed original; Decreto nº 12.002/2024, art. 73) from *retificação* (manifest slip / *lapso manifesto*; Decreto nº 12.002/2024, art. 74, including material error not affecting substance or scope under § 3º).
LINDB art. 1º, §§ 3º–4º distinguishes corrections before commencement (the vacância period restarts) from corrections to a law already in force (considered new law).
The adapter preserves the source term, official act provenance, affected scope, and classification rule.

### Classification rules

| Rule ID | Event | Default classification | Required records and effect |
| --- | --- | --- | --- |
| `E-BR-R01` | *Retificação* / official *errata* before Commencement (correcting manifest slip or publication error) | **Non-legal correction** | Create a new official-correction record linked to original and corrected publications; preserve original Text version artefact and create the corrected official Text version/artefact with its own provenance. It is not a Legal change. Any applicable vacância/LINDB period restarts from the new publication under `T-BR-R12`; recompute temporal resolution with provenance. |
| `E-BR-R02` | *Republicação* before Commencement for a publication that did not correspond to the signed original (including partial republication) | **Non-legal correction** | Same distinct-artefact discipline as `E-BR-R01`; link original/republished/partial scope; restart applicable vacância period from the republication and record scope/completeness. If the source indicates a substantive new act rather than correction, classify under the applicable Legal change rule instead. |
| `E-BR-R03` | *Retificação* after Commencement that changes enacted wording or legal text | **Legal change** (`retificacao_em_vigor`) by default | Preserve the original Text version; create a new corrected Text version with official-correction provenance and a Legal change targeting affected Provisions with replace/insert/delete intent and Cessation/Commencement assertions as appropriate. LINDB art. 1º, § 4º treats the correction as new law; resolve its own commencement from the correction act/publication (`T-BR-R13`). |
| `E-BR-R04` | *Republicação* after Commencement that changes enacted wording or legal text | **Legal change** (default) unless the official act itself establishes a publication-only correction not affecting normative content | Same records as `E-BR-R03`. If the official act merely conforms the publication to the signed original and does not change normative content, record as non-legal correction with explicit provenance and scope caveat; if contested, represent both classifications with their provenances rather than silently choosing. |
| `E-BR-R05` | Purely material *retificação* under Decreto nº 12.002/2024, art. 74, § 3º, explicitly not affecting substance or reach of the act and issued before any legal effect of the slip | **Non-legal correction** | Applies after Commencement only when the official source expressly makes the art. 74, § 3º classification and the change provably does not alter normative content/scope. Still create a corrected Text version/provenance link so exact stored text is accurate; retain original artefact and record the classification assumption. |
| `E-BR-R06` | *Retificação* / *errata* after Commencement that changes a date, vigência clause, temporal term, or legally operative scope | **Legal change** by default (never a mere typo correction) | Re-open or create new temporal resolution records under the corrected term; preserve both before/after resolutions with provenance. |
| `E-BR-R07` | Correction/republication with unclear timing or unclear intent, missing official act, or source disagreement | **Unresolved classification** | Preserve all artefacts and candidate classifications (`legal_change` vs `non_legal_correction`) with provenance and uncertainty; do not overwrite original or silently pick. |
| `E-BR-R08` | *Errata* or web-page fix not issued as an official act/publication | Source/editorial metadata, not a Legal change or official correction | Record as source-artefact discrepancy; cannot alone establish enacted change. |

### Correction record requirements and edge cases

- **E-BR-07 — Never overwrite.** The original publication and every correction/republication stay distinct immutable source artefacts and records linked by provenance.
  A corrected Text version does not delete, mutate, or retroactively replace the original capture record.
- **E-BR-08 — New Text version, not a modified one.** Because Text versions are immutable, a corrected official text state is a new Text version (or a correction-provenance record attached to a newly ingested corrected publication) with explicit Editorial status and provenance; existing Text versions are never edited.
- **E-BR-09 — Partial corrections.** A partial *retificação* or *republicação* records its bounded scope (affected Provisions/pages/artefact portions) and completeness.
  Provisions outside the corrected scope retain their relation to the original text state; partial publication is not assumed to restate the whole act.
- **E-BR-10 — Correction of amendments/instruction text.** A correction to an amending act's instruction Provision is classified under the same policy with respect to the amending act and its Legal changes; affected changes target the same underlying law but retain correction provenance.
  If the original instruction was wrong and later corrected before commencement, the corrected instruction/Text version governs; if after commencement, the corrected effect follows `E-BR-R03`/`E-BR-R06`.
- **E-BR-11 — Corrections and Cessation/Commencement.** A correction can affect which Text version is in force for a Query position; derived views use correction records and temporal assertions, surface the correction event, and never rewrite historical Text versions or erase the prior reading's provenance.
- **E-BR-12 — Official source conflicts.** If DOU certified edition and DOU XML/HTML disagree, the certified edition is primary authority; preserve both artefacts and record the discrepancy.
  If official compilations disagree with the DOU or each other, preserve all provenances and surface conflict; never average or silently pick.
- **E-BR-13 — No editorial consolidation by difflaw.** difflaw records enacted Legal instruments/changes and source editorial statuses; it never performs editorial consolidation or turns a portal compilation into an enacted change or official merged text.
  An enacted consolidation law is modeled as an ordinary Legal instrument/change family `consolidacao` with source-backed successor/predecessor relations where evidenced.
- **E-BR-14 — Veto, override, and publication events.** Veto messages, promulgation of vetoes, override publications, extra editions, and supplements are distinct source artefacts with provenance.
  They are not flattened into one "corrected" text; links to resulting Legal changes/Text versions follow the veto/override rules in [`temporal-and-change.md`](temporal-and-change.md).
