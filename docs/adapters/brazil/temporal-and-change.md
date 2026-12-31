# Brazilian temporal and change doctrines

- **Adapter:** `br` `0.1.0` (draft)
- **Last updated:** 2026-12-31
- **Part of:** [Brazilian legal-system adapter](README.md)
- **Rule prefix:** `T-BR-`

This document defines Brazilian **Legal time** roles, resolution of **Declared temporal terms** into **Resolved temporal assertions**, local **Legal change** kinds and **Change operation** mappings, revocation/reception doctrines, and **Provision lineage** refinements.
It follows the core temporal and change model: the core stores declarations and resolved assertions but never computes Brazilian legal time.

## 1. Legal time roles and declarations

- **T-BR-01 — Time is Legal time.** Only enactment/issuance, publication, **Commencement**, **Applicability**, and **Cessation** are modeled legal-time roles.
  Capture time, retrieval time, portal update time, and edition processing time are provenance metadata, not **Legal time**.
- **T-BR-02 — Enactment/issuance subroles.** Brazilian source events *assinatura*, *sanção*, *promulgação*, and *edição* are mapped to the core enactment/issuance role with a local subrole and verbatim source label:
  - *sanção* and *assinatura* are issuance/enactment provenance for laws, decrees, and medidas provisórias;
  - *promulgação* is enactment/issuance provenance (for example, constitutional amendments are promulgated by the Mesas under Constituição, art. 60, § 3º; laws are promulgated after sanction);
  - for a constitutional amendment, promulgation is its enactment/issuance event; publication in the DOU is a separate publication fact;
  - when a source reports only one date, do not manufacture the missing date; keep unknown/unspecified.
- **T-BR-03 — Publication is separate from enactment and commencement.** Publication date is the date of official DOU publication (or the declared official historical publication), distinct from signature, sanction, promulgation, and entry into force.
  A law signed on one date and published on another has both facts represented with their own provenances.
- **T-BR-04 — *Vigência* mapping.** Source statements about *vigência* are declared temporal terms about commencement and cessation, not a generic "validity" property.
  *Entra em vigor*, *início de vigência*, and equivalent source wording declare **Commencement**; *deixa de vigorar*, *revogação*, and equivalent cessation wording declare **Cessation**.
- **T-BR-05 — *Eficácia* is ambiguous.** *Eficácia* in Brazilian sources may mean legal force (*vigência*), practical production of effects (*produção de efeitos*), or applicability.
  The adapter preserves the source term and maps it only when context resolves the sense:
  - *entra em vigor* / *vigência* → **Commencement**;
  - *produção de efeitos* / *passa a produzir efeitos* / *aplicabilidade* → **Applicability** when distinct from force;
  - otherwise leave the declared term ambiguous/mapped with uncertainty.
- **T-BR-06 — Declared terms stay verbatim.** Every **Declared temporal term** preserves the source text (for example, `esta Lei entra em vigor na data de sua publicação`, `após decorridos 45 (quarenta e cinco) dias de sua publicação oficial`, `entra em vigor em 1º de junho de 2024`, `vigência`, `Vide`, `produção de efeitos postergada`) plus the Provision/Reference and artefact provenance.
- **T-BR-07 — Resolved assertions are adapter-owned and provenance-bearing.** Every **Resolved temporal assertion** carries the rule ID and adapter version, input declared terms and publication/other facts, calendar/boundary assumptions, certainty/condition, resolution state (`resolved`, `partially_resolved`, `unresolved`, `conflicting`), and source provenance.
  Multiple or conflicting resolutions are kept side by side; the core never chooses one.

## 2. Calendar, boundaries, and counting

- **T-BR-08 — Calendar and time zone.** Dates use the Gregorian calendar in Brazilian civil time (`America/Sao_Paulo`).
  Official DOU dates and legal dates are date-only unless a source states a time; time-of-day is not invented.
- **T-BR-09 — Date-only expansion.** A Query position given as a date `D` expands to the Brazilian civil day beginning at `D 00:00 America/Sao_Paulo`, with the expansion assumption recorded in the view.
  A date-only **Commencement** on `D` is in force from the start of `D`; a date-only **Cessation** on `D` ends effect at the start of `D`.
  The ordinary effective interval is therefore half-open `[Commencement, Cessation)`.
- **T-BR-10 — Counting with vacatio.** For laws with a vacância period, LC nº 95/1998, art. 8º, § 1º (as amended by LC nº 107/2001) counts the publication date and the last day of the period, with commencement on the day following the complete period.
  Under that rule, a clause `após decorridos N dias de sua publicação oficial` resolves to `publication_date + N calendar days` (for example, publication on 1 November with 45 days starts on 16 December).
- **T-BR-11 — Other counting units.** For clauses counted in business days, weeks, months, or years under Decreto nº 12.002/2024, art. 18, parágrafo único, the adapter records the unit and calendar assumptions.
  Business days exclude Saturdays, Sundays, and applicable federal official holidays/non-working days; the pinned holiday calendar is part of the resolution provenance.
  Month/year anniversaries use Brazilian civil calendar arithmetic (clamp to the last valid day of the target month when necessary, with the assumption recorded).
- **T-BR-12 — Source-weekday qualifiers.** Clauses such as *no primeiro dia útil* or a named month-day are resolved only when the source supplies enough calendar context; otherwise the term remains partly resolved or conditional.

## 3. Resolution rules for Declared temporal terms

The following rule IDs are the adapter's ordinary resolution rules.
Each emitted assertion records the rule ID, inputs, and assumptions; matching is on the declared term plus source context, not on hidden inference from current portals.

| Rule ID | Declared term / trigger | Resolution and assumptions |
| --- | --- | --- |
| `T-BR-R01` | Explicit `entra em vigor na data de sua publicação` (or equivalent immediate-force clause) | **Commencement** = official publication date. Applicability follows Commencement unless separate deferment/condition is stated. |
| `T-BR-R02` | Explicit `após decorridos N dias de sua publicação oficial` / `N dias após a data de sua publicação` | Use `T-BR-10`: **Commencement** = publication date + N calendar days. |
| `T-BR-R03` | Explicit fixed calendar date (`entra em vigor em 1º de junho de 2024`) | **Commencement** = that date; if a weekday/business-day qualifier is present, resolve under `T-BR-11` or mark conditional. |
| `T-BR-R04` | Explicit ordinal week/month expression under Decreto nº 12.002/2024, art. 18, II (for example `no 5º dia do segundo mês subsequente`) | Compute from publication date under Decreto nº 12.002/2024; record counting and boundary assumptions. |
| `T-BR-R05` | Law (ordinary, complementary, delegated, or decree-law) with no express contrary commencement clause | Apply LINDB (Decreto-Lei nº 4.657/1942), art. 1º: **Commencement** = 45 days after official publication in national territory. For applicability/obligatoriness in foreign territories, art. 1º, § 1º supplies three months after official publication as a separate **Applicability** assertion. Preserve source uncertainty if the act's historical regime differs. |
| `T-BR-R06` | Constitution/2024 drafting rules where an act lacks an express clause contrary to its kind or period | Do not blindly apply the LINDB 45-day default to every instrument kind. For decrees, resoluções, and infra-legal acts, use the express clause; if absent, emit unresolved/conflicting candidates with provenance rather than inventing a default. |
| `T-BR-R07` | Medida provisória issuance and force | Under Constituição, art. 62 and Decreto nº 12.002/2024, art. 16, § 2º, an MP enters into force on publication unless it states postponed production of effects. **Commencement** = publication date by default; a postponed *produção de efeitos* is an **Applicability** assertion, distinct from force. Historical pre-EC nº 32/2001 MPs use the historical regime (including 30-day validity and re-editions) where evidenced; do not apply current rules silently to old MPs. |
| `T-BR-R08` | Medida provisória non-conversion / loss of efficacy | Under Constituição, art. 62, §§ 3º–4º and 7º, an MP not converted within 60 days (extendable once for 60 days; counting suspended during congressional recess) loses efficacy from its edition. Emit a conditional **Cessation** assertion: legal-time Cessation value anchored at issuance/edition as stated by the rule, event/deadline metadata, condition `não convertida em lei`, and assumptions for recess counting. Conversion creates a separate conversion law and **Enactment link**; if converted, record cessation of the MP's provisional regime per source evidence rather than inventing it. |
| `T-BR-R09` | Constitutional amendment (EC/ECR) with express commencement clause | Resolve from the express clause, including date/vacatio rules; preserve promulgation/publication separately. |
| `T-BR-R10` | Constitutional amendment with no express commencement clause | Emit multiple candidate **Resolved temporal assertions** (at least promulgation date and publication date, with appropriate rule provenance/certainty) rather than a single invented date. If a later source-backed determination exists, record it as a distinct assertion with provenance; do not erase the candidates. |
| `T-BR-R11` | 1988 Constitution original enactment | Enactment/promulgation and DOU publication are both recorded from the official source (5 October 1988); **Commencement** is recorded as 5 October 1988 with source/assumption provenance, and ADCT transitional terms are resolved from their own declared terms. |
| `T-BR-R12` | Pre-commencement correction republication for a law with vacância | LINDB art. 1º, § 3º: the period restarts from the new publication. Produce a new/updated resolution pinned to the correction publication date, retain the earlier declared/resolved record, and link the correction event. |
| `T-BR-R13` | Post-commencement correction affecting legal text | LINDB art. 1º, § 4º: the correction is treated as new law by default; classify under the official-correction policy and resolve its own commencement from the correction publication/act, preserving the prior text and its cessation/continuity provenance. |
| `T-BR-R14` | Revocation with no express temporal clause in the revoking act | **Cessation** of the target follows the revoking act's **Commencement** (resolved by the rules above), unless the revoking act or source law provides a different temporal rule. Preserve the target's prior text history; do not rewrite it. |
| `T-BR-R15` | Temporary vigência or conditional cessation (`vigorará até`, `enquanto`, `até que`) | Emit **Cessation** with the explicit date/period or with a condition/unknown value. If the endpoint/condition is not determinable, keep resolution partial/conditional; never guess a date. |
| `T-BR-R16` | Retroactive effect (`retroage`, `aplica-se a situações anteriores`, `ex tunc`) | Model as **Applicability** (possibly a past interval or condition) distinct from **Commencement**; keep the legal-time retroactive effect and do not rewrite prior Text versions or Legal changes. |
| `T-BR-R17` | Suspension, deferred effects, or conditional applicability (`suspensão`, `postergação da produção de efeitos`, `condicionado`) | Model through core **Legal change** condition/scope qualifiers plus **Applicability**/**Cessation** assertions; no special core type. Preserve condition and uncertainty. |
| `T-BR-R18` | Unrecognized or non-standard temporal wording | Keep the **Declared temporal term** verbatim with `unresolved` state and provenance; do not silently drop it or substitute a default without listing the assumption as a separate assertion. |

### Resolution output and conflict handling

- **T-BR-13 — Requested correctness over availability.** A Point-in-time view must show pending/not-yet-commenced, in-force, ceased, conditional, suspended, partial, unknown, and conflicting states where supported.
  Absence of a Provision is not reported as repeal unless an explicit Legal change or Temporal assertion establishes Cessation; otherwise report unknown/not covered.
- **T-BR-14 — Late facts and retroactivity.** Newly discovered facts or retroactive changes are recorded as new provenance-bearing assertions/records.
  They may change derived views at earlier Query positions; they do not rewrite stored immutable Text versions or erase earlier resolutions.
- **T-BR-15 — Same-date changes.** Multiple changes/commencements on the same date are not given an invented global order.
  Order only by explicit source/instruction sequence or documented adapter precedence; otherwise surface simultaneity/conflict/partiality.

## 4. Local Legal change kinds and operation mapping

Brazilian local change kinds are adapter-owned labels attached to core **Legal change** records.
A single amending instrument may produce many Legal changes, each with its own target **References**, instruction-provision provenance, and operation payload; grouping by source instrument is a derived view.

| Local kind / family | Portuguese source term(s) | Core mapping and ordinary operations | Scope/edge notes |
| --- | --- | --- | --- |
| `edicao_ato` | *promulgação*, *publicação*, *edição*, *entrada em vigor* of a new act | **Legal change** targeting the new Legal instrument; no Change operation needed for creation; issuance/publication/commencement provenance attached | Covers bringing an instrument into being. An amending act has this creation change for itself plus separate changes for what it amends. |
| `alteracao` | *altera*, *passa a vigorar*, *nova redação*, *modifica* | **Legal change**; **Change operation** `replace` for substituted wording; optional operations `replace`/`insert`/`delete` as instructed | Target at Provision/subtree level with explicit base context (version/time). `(NR)` is a drafting marker, not part of the normative instruction text for comparison. |
| `acrescimo` | *acrescenta*, *inclui*, *insere* | **Legal change**; **Change operation** `insert` | Instruction describes relative position/anchors and may use instruction-local keys; inserted Provision identities are minted in the resulting Text version, not pre-minted by the instruction. |
| `revogacao` | *revoga*, *revogado*, *suprime*, *exclui* | **Legal change**; **Cessation** assertion on target; optional **Change operation** `delete`/`remove` | Preserve original and resulting Text versions; retired Provision identities are not reused. |
| `ab_rogacao` | *ab-rogação* / total revocation | `revogacao` subtype targeting the whole Legal instrument or remaining scope; **Cessation** for the instrument | Do not force a separate core type; local label preserved. |
| `derrogacao` | *derrogação* / partial revocation | `revogacao` subtype targeting specific Provisions/subtree; **Cessation** for those targets | Distinct from full *ab-rogação*; preserve source wording and target scope. |
| `revogacao_expressa` | *revoga expressamente* | `revogacao` subtype with explicit source instruction and operation/cessation | Ordinary explicit revocation. |
| `revogacao_tacita` | *revogação tácita* / implicit revocation (incompatibility or comprehensive regulation, LINDB art. 2º, § 1º) | **Legal change** or interpretive assertion only with source-backed provenance, certainty/condition, and explicit scope | difflaw does not judge incompatibility or automatically infer tacit revocation from text similarity; if only inferred/annotated, mark interpretive/uncertain and surface as a lead/claim, not an automated legal fact. |
| `suspensao` | *suspende*, suspension of effect | **Legal change** with scope/condition and **Applicability**/**Cessation** assertions as applicable; no invented special type | Judicial suspension is outside initial enacted-history profile unless a later adapter declares a source/rule. |
| `prorrogacao_vigencia` | *prorroga vigência* | **Legal change** with **Cessation**/**Applicability** temporal change; source-backed scope | Used for explicit extensions such as MP validity extension; preserve old/new terms. |
| `recepcao` | *recepção*, *recepcionado*, reception under a new constitutional order | **Legal change** with local kind `recepcao`, target References to received instruments/Provisions, condition `compatível com a Constituição` and scope/provenance; no textual Change operations | Non-textual effect; do not automatically mark every pre-1988 act as received from a compilation annotation. Record reception only with explicit source/doctrine provenance; otherwise unknown/unassessed. |
| `promulgacao_veto` | *promulgação de veto*, promulgation of vetoed or overridden provisions | **Legal change** targeting the instrument/provisions with source-backed **Commencement**; provenance from veto/override publications | Veto/override event chain must preserve distinct DOU artefacts and not flatten the act into one text. |
| `consolidacao` | *consolidação* under LC nº 95/1998, art. 13 | Enacted **Legal instrument** + **Legal change** family `consolidacao` integrating related laws and expressly revoking incorporated laws; optional **Provision lineage** `successor`/migration relations only where source-supported | This is enacted consolidation, not difflaw editorial consolidation and not an editorial "consolidated" portal text. Preserve explicit successor/predecessor provenance. |
| `retificacao_em_vigor`, `republicacao_corretiva` | Post-commencement *retificação*/*republicação* affecting text | **Legal change** (default under official-correction policy) with `replace`/insert/delete intent and temporal/editorial provenance | See [`editorial-and-corrections.md`](editorial-and-corrections.md); pre-commencement corrections are non-legal corrections. |
| `sem_operacao_textual` | Non-textual effect or effect not expressible structurally | **Legal change** with no **Change operations**, validity/condition/scope qualifiers, and provenance | A change with no operations remains valid core data. |

### Change-operation and instruction rules

- **T-BR-16 — Operations are intent only.** Structured **Change operations** preserve intended effect and may be absent, partial, or conflict with resulting text.
  The authoritative result is the enacted **Text version** or source-backed record; conflicts resolve in favour of the Text version with provenance.
- **T-BR-17 — Instruction provenance.** For each amending change, record the enacting Legal instrument, the instruction Provision Reference (for example the article/paragraph of the amending act that commands the change), the Issuing body, the Official source, and publication reference.
  A change that applies broadly across an instrument may reference the full instruction scope and preserve raw instruction text.
- **T-BR-18 — Targets need base context.** Targets are core **References** qualified by an explicit base Text version, legal-time context, or unresolved status.
  Ambiguous or unresolved natural citations remain unresolved with raw citation text.
- **T-BR-19 — Added/removed units.** Insertions/removals use core identity rules: insertion mints new Provision identity in the resulting Text version; deletion retires without reuse; replacement/renumbering/moving preserves identity; cross-instrument movement/re-enactment mints new identity.
- **T-BR-20 — Splits, merges, and successors.** Local events such as *desdobramento*, *cisão*, *fusão*, *unificação*, or *recodificação* map to core **Provision lineage** kinds `split`, `merge`, `successor` only when source evidence supports continuity or new-identity transition.
  Apply the core continuity-preserving default; if no single continuation is clear, retire the old identity and mint new identities with explicit lineage rather than inferring from labels/text.
- **T-BR-21 — Lineage never from labels.** Matching article numbers or wording is at most an inferred hint and never creates identity or lineage.
- **T-BR-22 — Revocation cessation vs textual removal.** *Revogação* is a legal-effect doctrine with **Cessation**; `delete`/`remove` is an optional **Change operation** describing text intent.
  Do not collapse Cessation into a mere text deletion, and do not infer Cessation solely from absent text in a partial/compiled source.
- **T-BR-23 — No restoration by implication.** Per LINDB art. 2º, § 3º, a revoked law is not restored merely because the revoking law loses force, absent express provision.
  Record express restoration only with source evidence; do not compute automatic revival.
- **T-BR-24 — Non-textual effects remain valid.** Reception, temporary regimes, conditions, and other non-textual effects use ordinary Legal change records with qualifiers and temporal assertions, not invented core types.

## 5. Medida provisória, veto, and other edge regimes

- **T-BR-25 — MP is an instrument, not a proposal.** A medida provisória is a Legal instrument with immediate force-of-law effect and its own legal-time rules; congressional conversion is a separate Proposal/legislative process linked by provenance and an Enactment link when enacted.
  A *Projeto de Lei de Conversão* (PLV) is a **Proposal**, not a Legal change; the conversion law is a separate Legal instrument.
- **T-BR-26 — MP amendment/emenda and re-edition.** Congressional amendments to an MP and relator texts live in proposal history; pre-EC nº 32/2001 re-editions are distinct historical issuance events with their own provenance and must not be flattened into one undated source.
- **T-BR-27 — Veto and override chronology.** Partial/total veto messages, promulgation of vetoes, and override publications are distinct official artefacts and events.
  A vetoed provision is not silently treated as enacted text; its eventual promulgation is a source-backed change, and unresolved veto status remains visible.
- **T-BR-28 — Decreto regulamentar does not amend law by itself.** A regulatory decree ordinarily implements or details a law/MP and is its own Legal instrument; it is not automatically a Legal change to the statute unless an explicit source-backed amendment/effect exists.
  Failure to find a regulation is a coverage/evidence gap, never proof of non-existence of obligations or repeal.
- **T-BR-29 — Deferred regimes remain explicit.** Pre-1988 act types, constitutional-text-equivalent international acts, state/municipal commencement rules, and judicial effects are not guessed under `br 0.1.0`; records outside the declared doctrine are unresolved/not covered until a later adapter version declares the rule.
