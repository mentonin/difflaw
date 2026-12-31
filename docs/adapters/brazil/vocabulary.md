# Brazilian vocabulary and instrument mappings

- **Adapter:** `br` `0.1.0` (draft)
- **Last updated:** 2026-12-31
- **Part of:** [Brazilian legal-system adapter](README.md)
- **Rule prefix:** `M-BR-`

This document maps Brazilian legal vocabulary and instrument types to core terms.
Original Portuguese terms stay beside their mappings.
Equivalence is intentionally partial where Brazilian usage is narrower, broader, or context-dependent.

## Mapping posture

- **M-BR-01 — Preserve the original term.** Every mapping record stores the original Portuguese term or source label verbatim, including diacritics, alongside the mapped core concept.
- **M-BR-02 — Context before mapping.** Words such as *norma*, *lei*, *código*, and *dispositivo* have multiple senses.
  The adapter maps the sense evidenced by the source context; when context is unclear it preserves the raw term and records an ambiguous or unresolved mapping rather than guessing.
- **M-BR-03 — Instrument kind is an assertion, not identity.** A local instrument kind is a provenance-bearing assertion derived from the source epigraph/heading, enactment metadata, or an explicit adapter classification.
  A title or nickname such as *Código Civil* is not identity and does not by itself change the local kind.
- **M-BR-04 — No core legal hierarchy.** Brazilian priority or hierarchy rules (for example complementary versus ordinary law) are local substantive metadata, not a core ranking or validity rule.
  The core models instrument relations only through its generic record and explicit provenance.

## Legal instrument kinds

In the table, "local kind" is the adapter-owned label stored as a typed mapping; the core object is always **Legal instrument** unless stated otherwise.
"Ordinary use" describes how the adapter classifies a source heading or official act; edge cases follow the notes.

| Original Portuguese term / label | Local kind | Core mapping | Ordinary use and equivalence/scope notes |
| --- | --- | --- | --- |
| *Constituição* / *Constituição da República Federativa do Brasil de 1988* | `constituicao` | **Legal instrument** | A constitution is an ordinary Legal instrument with adapter-local type and title information; it is not a separate core object. The 1988 Constitution has its own identity and enactment/publication provenance. |
| *Ato das Disposições Constitucionais Transitórias* (ADCT) | `ato_disposicoes_constitucionais_transitorias` | **Legal instrument** | Default representation in `br 0.1.0`: a separate Legal instrument enacted together with the 1988 Constitution, sharing its constituent enactment provenance and carrying the adapter-local relation `anexo_constitucional` to the Constitution. This matches its distinct official title and LexML URN (`urn:lex:br:federal:ato.disposicoes.constitucionais.transitorias:1988-10-05;1988`). Citations may qualify *art. 1º do ADCT*. |
| *Emenda Constitucional* (EC) | `emenda_constitucional` | **Legal instrument** | An EC is both its own Legal instrument and the source of **Legal changes** targeting the Constitution and ADCT. Its enactment/promulgation by the Mesas of the Câmara and Senado and its separate publication remain provenance. Proposal origin is a PEC (**Proposal**). |
| *Emenda Constitucional de Revisão* (ECR) | `emenda_constitucional_revisao` | **Legal instrument** | A distinct historical constitutional-amendment kind under the ADCT review procedure (1994). Map to the same core object and change mechanics as an EC, but retain the separate local kind and do not mix its numbering series with ordinary ECs. |
| *Lei complementar* | `lei_complementar` | **Legal instrument** | Official epigraphs use `LEI COMPLEMENTAR Nº ...`. It is a law type with its own constitutional approval quorum and reserved subject matter; those are local legal facts, not core type differences or a core hierarchy rule. |
| *Lei ordinária* / *Lei* | `lei_ordinaria` | **Legal instrument** | Ordinary official epigraph `LEI Nº ...`. Where an official source only says *lei* without enough metadata, record the source wording and an uncertain classification assertion rather than inferring from content. |
| *Lei delegada* | `lei_delegada` | **Legal instrument** | Elaborated by the President under congressional delegation (Constituição, art. 68). The delegation resolution and authorization provenance are recorded; the resulting instrument is a Legal instrument. |
| *Decreto-lei* | `decreto_lei` | **Legal instrument** | Historical executive act with force of law, received or not under later constitutional orders. Do not create new post-1988 decreto-lei as ordinary coverage; classify historical acts with source provenance and applicable historical regime. |
| *Medida provisória* (MP) | `medida_provisoria` | **Legal instrument** | Issued by the President with force of law under Constituição, art. 62. It is not a **Proposal**; it becomes law with immediate normative effect while congressional conversion is pending. Conversion produces a separate law (for example a *lei de conversão*) with an explicit **Enactment link**; the MP's own temporal and cessation rules are in [`temporal-and-change.md`](temporal-and-change.md). |
| *Decreto* | `decreto` | **Legal instrument** | Generic official type covering distinct local roles: regulatory decree (*decreto regulamentar*, often based on art. 84, IV), autonomous decree (*decreto autônomo*, art. 84, VI), and promulgation decrees for international acts. Record the role/basis from the source as a separate local subtype assertion; do not assume every decree has the same legal effect. |
| *Decreto legislativo* | `decreto_legislativo` | **Legal instrument** | Congressional act not subject to presidential sanction, used for matters reserved to Congress (including, for example, disciplining relations affected by a non-converted MP). Issuing body and procedure are provenance. |
| *Resolução* | `resolucao` | **Legal instrument** | Congress or either house resolution; also used for normative resolutions of other bodies. The issuing body and legal basis are essential; do not treat every document titled *resolução* as legislation. |
| *Código* | `codigo` as title/label convention, not by itself an instrument kind | **Legal instrument** (with the source's enacting kind) | *Código* is a title or collection-style designation, not a separate species of legal act and not a core object. The underlying instrument keeps its enacting kind, such as *Lei nº 10.406/2002* (Código Civil), *Decreto-Lei nº 2.848/1940* (Código Penal), *Lei nº 5.172/1966* (Código Tributário Nacional), or *Lei nº 8.078/1990* (Código de Defesa do Consumidor). Store *código* as a preserved title/label mapping. |
| *Estatuto* | source enacting kind, with title tag `estatuto` | **Legal instrument** | Often an ordinary law with a title designation (for example *Estatuto da Criança e do Adolescente*). Do not create a separate core type solely from the title; retain the title as a preserved label. |
| *Regimento*, *regulamento*, *portaria*, *instrução normativa* | `regimento`, `regulamento`, `portaria`, `instrucao_normativa` where in declared scope | **Legal instrument** | These are infra-legal or internal administrative acts with varying issuing bodies and scope. They are outside ordinary first-slice federal-law coverage unless a coverage declaration includes them; if included, map as Legal instruments and keep the issuing body, basis, and editorial status explicit. A document titled *regulamento* appended to a decree is not automatically a separate instrument; preserve source structure. |
| *Tratado* / *acordo internacional* | `tratado` or `acordo_internacional` if declared | **Legal instrument** where enacted into Brazilian law by the applicable procedure | Deferred edge case in `br 0.1.0`. International acts may enter through legislative decree and promulgation decree, or under the constitutional-equivalent treaty procedure; do not auto-map a treaty text to a Legal instrument without source evidence of its Brazilian enactment/publication path. |

## General legal vocabulary

| Original term | Local sense | Core mapping | Equivalence and scope notes |
| --- | --- | --- | --- |
| *Ato normativo* | Generic normative act | **Legal instrument** when it denotes a discrete enacted/issued work | If used loosely for a provision, rule, or set of acts, preserve the raw term and do not force a mapping. |
| *Norma* | Broad term for a rule, provision, or legal order | **Provision** when it denotes an addressable normative unit; **Legal instrument** when it denotes an enacted work; otherwise content or unresolved | Highly context-dependent. Preserve the original term and record the chosen sense and provenance. |
| *Lei* | Statute or "the law" as a legal order | **Legal instrument** when referring to a specific act; not a core object when used abstractly for the legal order | Do not turn every occurrence of *lei* in prose into an instrument or a **Reference**. |
| *Dispositivo* | Provision-unit sense defined by LC nº 95/1998, art. 10, parágrafo único: *artigo*, *parágrafo*, *inciso*, *alínea*, *item* (and *subitem* in later drafting rules) | **Provision** for an addressable unit | Where the source uses *dispositivo* loosely for a text passage or normative command, map to **Provision** only if addressable; otherwise it is content or an unresolved mapping. |
| *Texto normativo* | Normative wording | Content of a **Text version** or **Provision**, context-dependent | Not itself a Text version. |
| *Versão* / *texto compilado* | Editorial presentation or updated text | **Text version** only when it is a coherent immutable content state with provenance and **Editorial status**; otherwise a source artefact or editorial annotation | Compiled/updated portal texts are not enacted text. See [`editorial-and-corrections.md`](editorial-and-corrections.md). |
| *Alteração* | Amendment or change | **Legal change** when enacted; **Proposed change** in a **Proposal**; **Diff** only when comparing states | Never map a textual diff or a compilation annotation directly to a Legal change. |
| *Revogação* | Repeal/revocation | **Legal change** with **Cessation** effect (`revogacao` kind family) | See [`temporal-and-change.md`](temporal-and-change.md) for *ab-rogação*, *derrogação*, express/tacit revocation, and edge cases. |
| *Vigência* | Period or start of legal force | **Commencement** for its start, **Cessation** for its end, **Legal time** as the concept, and **Temporal assertion** for source-stated facts | *Vigência* is not the same as publication or applicability; source-stated terms stay **Declared temporal terms** until resolved. |
| *Vacatio legis* | Period between publication and commencement | **Declared temporal term**; resolves to a later **Commencement** (or none if immediate) | The adapter owns counting and default rules. |
| *Eficácia* | Effective force or practical effects | Context-dependent: **Commencement** when it means entry into force of vigência; **Applicability** when it means production of effects in situations or time; otherwise preserve raw and mark ambiguous | Do not automatically map every *eficácia* to Applicability. |
| *Aplicabilidade* | Field or time of governing situations | **Applicability** | Distinct from Commencement and may be retroactive or conditional. |
| *Recepção* | Reception of prior law under a new constitutional order | Adapter-local **Legal change** kind `recepcao` or explicit provenance-backed continuity assertion with condition | No special core type; see temporal/change document. |
| *Retificação* / *republicação* / *errata* | Official correction or corrected publication | **Official correction** event classified as non-legal correction or **Legal change** by policy | See [`editorial-and-corrections.md`](editorial-and-corrections.md). Preserve the original and correction artefacts separately. |
| *Compilação* | Editorial gathering of amendments into a reference text | Source artefact with **Editorial status** `official_compiled_text`, not a Legal change or **Text version** by default | Compilation has no legal effect and does not replace the DOU. |
| *Consolidação* | Enacted consolidation law or editorial "consolidated" presentation | Enacted consolidation under LC nº 95/1998, art. 13 is a **Legal instrument** / **Legal change** family `consolidacao`; an editorial consolidated presentation is an editorial status, not a Legal change | Never perform editorial consolidation. See [`editorial-and-corrections.md`](editorial-and-corrections.md). |
| *Sanção* / *veto* / *promulgação* / *publicação* | Enactment-process events | **Legal time** facts on **Legal changes**, **Text versions**, or **Proposals** as appropriate; sanction and promulgation are enactment/issuance facts, publication is a publication fact | Approval/veto are proposal-side or enactment-process events; they are not automatically a Legal change affecting other law. |
| *Autoria* / *ementa* / *epígrafe* / *preâmbulo* / *fecho* | Instrument metadata or preliminary/final text | **Provision** only where the adapter declares it addressable (for example *preâmbulo*); *epígrafe*, *ementa*, and *fecho* are document metadata or content blocks with provenance | Preserve exact text; do not turn every heading or signature into a Provision. |
| *Nota editorial* / *anotação* | Editorial annotation such as `(Redação dada pela ...)`, `(Incluído pela ...)`, `(Revogado ...)`, `(Vide ...)`, `(NR)` | Editorial/provenance markup, not enacted text and not a **Legal change** or **Provision** | May be used as a lead for source investigation; never enters enacted content. See comparison and editorial policies. |
| *Situação* (for example "Revogada", "Não consta revogação expressa") | Portal field describing referential status | Source-provided editorial metadata, not a **Temporal assertion** or proof of **Cessation** | Absence of express revocation or a portal status field does not establish legal effect. |

## Proposal vocabulary

Proposal kinds, stages, and outcomes are documented in [`proposals-and-comparison.md`](proposals-and-comparison.md).
Their core mapping is **Proposal**, **Proposal version**, **Proposed change**, and **Enactment link**; no Brazilian proposal term is a new core object.

## Related terms owned by other adapter documents

- Structure terms such as *artigo*, *parágrafo*, *inciso*, *alínea*, *item*, *subitem*, *parte*, *livro*, *título*, *capítulo*, *seção*, *subseção*, *anexo*, *apêndice*, *quadro*: [`structure-and-citations.md`](structure-and-citations.md).
- Temporal and change doctrines such as *vigência*, *vacatio legis*, *revogação*, *derrogação*, *ab-rogação*, *recepção*, and *medida provisória* mechanics: [`temporal-and-change.md`](temporal-and-change.md).
- Editorial status labels such as *texto compilado*, *texto atualizado*, *publicação original*, *republicação*, and *retificação*: [`editorial-and-corrections.md`](editorial-and-corrections.md).
