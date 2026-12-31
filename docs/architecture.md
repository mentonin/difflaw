# difflaw architecture

This document describes difflaw's conceptual architecture.
It is technology-free and deliberately makes no commitments about implementation stack, storage, schemas, APIs, UI layout, or runtime architecture.
Canonical term definitions live in [`GLOSSARY.md`](../GLOSSARY.md); the rationale and rejected alternatives for major decisions live in [`docs/adr/`](adr/).

difflaw is a reading-first product for comparing legal text across time and proposals.
Its foundation is a legal-system-independent core domain model, with explicit legal-system adapters mapping local law and sources onto that core.

## Domain model

### Legal systems, instruments, and provisions

A **Legal system** is a legal order whose legal instruments difflaw models; legal systems may nest.
A **Legal-system adapter** is the explicit, versioned, provenance-bearing mapping between a legal system's local vocabulary, structure, citations, identifiers, temporal and change doctrines, source parsing, comparison policies, and validation rules and the core.
Brazil is the first legal system targeted by an adapter; it is not a core assumption.

A **Legal instrument** is the durable identity of an enacted legal work across its text history.
Titles, numbers, and external identifiers are labels or mappings, never identity.
There is no first-class legal code or corpus entity in the core: code-wide and corpus-wide readings and diffs are derived selections with explicit criteria, provenance, and completeness flags.
Where a legal system enacts a code as a single act, it is an ordinary Legal instrument with adapter-local type and title information.
An instrument may have explicit successor/predecessor relations to support reading across recodification and consolidation boundaries.

A **Provision** is an addressable structural or normative unit within a Legal instrument, such as an article, paragraph, item, part, chapter, annex, or schedule.
The body of a **Text version** is one ordered, recursively nested tree of Provisions.
Adapters declare which unit kinds are addressable, how they nest, and which structures are valid; structural versus normative is adapter-defined kind and role, not a separate core type.
Unlabelled prose blocks, inline spans, words, and table cells are content, not Provisions.
Main bodies, annexes, and schedules are top-level parts of the same tree.

Each Provision has an opaque, never-reused identity scoped to its Legal instrument.
Identity is independent of kind, label, number, structural path, external identifiers, content, and placement.
Content, order, headings, labels, path, and placement are version-scoped occurrences.

Insertion mints a new Provision identity.
Deletion or repeal retires an identity without reuse.
Renumbering, moving, and ordinary text replacement preserve identity.
Cross-instrument movement or re-enactment mints a new identity.
Splits and merges use a continuity-preserving default: one clear continuing successor keeps the original identity, while new branches or a genuinely new merged provision receive new identities.
If no single continuation is clear, the original is retired and new identities are minted.

**Provision lineage** is explicit, directed, many-to-many continuity data with provenance and kind across text versions.
The core vocabulary is extensible and includes `split`, `merge`, and `successor` for new-identity transitions such as repeal plus re-enactment, transfer, or recodification.
Same-identity transitions carry no lineage edge.
Lineage is never inferred solely from matching labels, paths, or text; ambiguity prefers a new identity plus explicit lineage over false continuity.

### Content, citations, and references

Text content is presentation-neutral structured content: blocks carrying legal or document structure such as paragraphs, headings, quoted text, tables, and notes or footnotes, with exact legal characters.
Typography, layout styling, source markup, and editorial markup are presentation or raw-source provenance, not authoritative core content.

The core defines no universal human-readable citation grammar or external identifier syntax.
A **Citation** is an adapter-defined human-readable name for a Legal instrument or Provision, such as a label or path.
Citations are version-scoped, may change across text versions, and are not identity.

A **Reference** is a core structured pointer that can target a Legal instrument, a Provision identity, a Provision subtree, an ordered range within a version or time context, or an inline text locality.
A Reference may carry raw citation text, version or time qualifiers, source, resolution state, and provenance.
Adapters resolve references against a version or point-in-time context.
Unresolved and ambiguous references remain representable.
Ranges are context-relative and may resolve differently at different times.
A retired historical Provision identity may still be referenced.

Structural invariants hold regardless of adapter:

- A Text version may cover only a bounded part of an instrument; absence from a partial version does not imply deletion or retirement.
- Within one Text version, a Provision identity occurs at most once in the tree.
- A Provision may have zero children and zero content blocks; adapters may constrain valid shapes by kind.
- Provision identity is unique within its Legal instrument, and References are interpreted with that instrument identity.

### Text versions and derived readings

A **Text version** is a coherent, immutable, authoritative content state of a Legal instrument or explicitly bounded part.
It carries its scope, source, provenance, editorial status, and any temporal assertions about it.
It is content, not a file format, and is never synthesized from change instructions.

A **Point-in-time view** is a derived reading at an explicit **Query position**, assembled from Text versions and Legal changes under adapter-owned effectivity rules.
It carries its sources, assumptions, statuses, and completeness.
It is never authoritative law.

A **Derived materialization** is a coherent text state computed for a Point-in-time view where no complete source version exists.
It is pinned to its input Text versions, Legal changes, and assumptions, may be stored or cached, and is never a Text version or authoritative text.

A **Hypothetical reading** is a marked derived reading of enacted law with a Proposal version's Proposed changes applied for comparison.
It is never a Point-in-time view, Text version, or legal fact.

### Legal changes and proposals

A **Legal change** is one coherent enacted event, relationship, or effect that changes, commences, suspends, repeals, or otherwise affects law.
All enacted effects share one extensible record shape:

- stable identity and provenance;
- one or more target References to existing law;
- optional structured **Change operations**;
- scope, completeness, certainty, and condition qualifiers;
- temporal qualifier slots.

Local kinds and doctrines are adapter-defined labels and mappings; the core has no closed change-kind taxonomy and makes no substantive validity judgment.
Bringing a new Legal instrument into being is a Legal change targeting that instrument, with issuance provenance also recorded on the instrument.
An amending or omnibus instrument may give rise to many Legal changes; grouping them by source instrument is a derived view, not a core container.

Each change carries source provenance, including the enacting Legal instrument, instruction Provision references, Issuing body, and Official source.
There is no separate core Authority object.

Changes target existing law through References with an explicit base version or time context.
Unresolved or ambiguous natural citations remain representable.
Inserted provisions have no pre-minted identity; instructions describe position relative to existing anchors or proposed labels and may use instruction-local keys.
The resulting Text version mints the new identities.

**Change operations** are optional, provenance-bearing descriptions of intended effect from a small extensible core vocabulary: insert, delete/remove, replace, move, renumber, split, merge, plus an escape hatch for unstructured or adapter-defined effects.
Operations record intent and are never authoritative text.
The resulting Text version is authoritative, and a Diff is derived.
Conflicts between an operation payload and resulting text resolve in favour of the Text version, with provenance.
A change with no operations, such as a non-textual effect, remains valid.

A **Proposal** is a pre-enactment legislative project with its own identity, lifecycle, and immutable **Proposal versions**.
Proposal versions reuse the presentation-neutral structured content model for proposed text, with addressable units scoped to that proposal version.
Durable Provision identity and lineage begin only in an enacted Legal instrument.

**Proposed changes** are first-class records attached to Proposal versions.
They share the generic change-description shape of a Legal change — targets resolved against an explicit base context, optional Change operations, proposed content — while living entirely in the proposal timeline.
A proposed change never creates or mutates enacted versions.
An "as if enacted" reading is a Hypothetical reading or Diff, never a Text version or forked history.

Proposal lifecycle events and status transitions are provenance-bearing; local stage and outcome names are adapter-defined.
Approval is a proposal-side event, distinct from enactment.
**Enactment links** explicitly connect enacted Legal instruments or Legal changes to originating Proposal versions, and optionally individual Proposed changes.
They record provenance without in-place conversion or forced one-to-one mapping; one-to-many, many-to-one, altered, partial, and unmapped enactment are allowed.
Proposal history remains immutable and separate; enacted history remains authoritative.

## Temporal model

Only **Legal time** is a modeled temporal axis: enactment or issuance, publication, **Commencement**, **Applicability**, and **Cessation**.
Enactment and publication are issuance and provenance facts.
Commencement is when a Legal change or Legal instrument begins to have legal force.
Cessation is when legal effect ends.
Applicability is when a Text version, Provision, or Legal change governs situations, distinct from force and possibly retroactive or conditional.
There is no generic amendment date; an amendment's dates are temporal facts about its instrument or Legal change.

There is no modeled record-time axis or as-recorded mode.
Capture and ingestion metadata may exist as ordinary provenance, but it is not a queryable temporal axis.

Temporal facts are provenance-bearing **Temporal assertions** with a role, value, provenance, certainty or condition qualifier, and resolution state.
Values may be dates or instants, bounded or open intervals, unknown or partial values, or adapter-owned relative or conditional expressions.
Adapters own calendars, time zones, precision, and boundary conventions.

Source-**Declared temporal terms** are kept separate from adapter-produced **Resolved temporal assertions**.
Adapters own all commencement and effectivity doctrines, precedence rules, and date arithmetic.
Resolved assertions carry provenance and rule assumptions.
Multiple or conflicting resolutions remain representable; the core never computes legal-system time rules.
Delayed effects such as *vacatio legis* are declared terms resolved to a later Commencement; before then the effect is pending.

Base facts are sparse, immutable authoritative Text versions and Legal changes.
Point-in-time views are derived readings, not stored authoritative versions.
A view at a Query position — a Legal time coordinate with selected instruments, Provisions, or derived code selection, plus context such as Territorial scope and language — selects applicable authoritative Text version content where present, uses Legal changes and resolved temporal assertions to determine effects and explain transitions, and may compute a Derived materialization where source versions are incomplete.
The core imposes no canonical per-date snapshot chain and no per-provision validity interval model as primary storage.
Each Text version has stable identity and is an immutable authoritative state or explicitly bounded fragment, never a delta and never a node in a single ordered chain.
Undated or partial versions remain valid; there is no core current-version pointer or global sequence.

Retroactive changes and late-arriving facts may have legal-time effects predating publication or capture.
They are recorded as new provenance-bearing records without rewriting prior Text versions or Legal changes and without forking history; views at affected legal-time coordinates are recomputed.

Partial, conditional, suspended, and transitional effects use existing scope and certainty or condition qualifiers plus Temporal assertions on ordinary Legal changes and Provisions.
There are no special core types for transitional provisions, suspension, or provisional application.
The core never evaluates normative conditions or a person's concrete situation.
Views expose in-force, not-yet-commenced, pending, conditional, suspended, partial, incomplete, and conflicted statuses as applicable.

The core imposes no global total order on Legal changes.
Multiple changes on the same legal date may be simultaneous, partial, or ordered only by explicit source or instruction sequence or adapter precedence.
Overlapping or conflicting effects without explicit precedence surface as conflict or ambiguity in the view, never an invented tie-breaker.

Absence of a Provision at a Query position is reported as ended, repealed, or not yet commenced only when explicit Legal change or Temporal assertion evidence establishes it.
Otherwise it is unknown or not covered by available evidence.
Absence from a partial Text version or missing source never implies deletion.

An as-of query is defined by its Query position, with no record cutoff.
"As of date D" means the law in force and applicable at D using all known enacted Legal changes, including retroactive ones.
Date-only input is expanded with adapter-supplied boundary and calendar assumptions recorded in the view.
Only enacted history participates.
A view is reproducible from pinned inputs: selection and scope, Query position, adapter and effectivity rules and resolution assumptions, and the Text versions and Legal changes used.
It exposes selected text or an explicitly marked Derived materialization, applied and considered changes and sources, statuses, conflicts, completeness, and provenance.

The Proposal timeline remains wholly separate.
Proposal versions and Proposed changes have their own dates and lifecycle and target enacted law only through explicit base contexts.
Only Enactment links bridge proposal and enacted history.

## Diff model

A **Diff** is a derived, two-sided comparison between two explicit content states — Text versions, Point-in-time views, Derived materializations, Proposal versions, or a Hypothetical reading — with an explicit base and result, scope, pinned **Comparison policy**, and provenance.
It is recomputable and is never authoritative text, a Legal change, or a legal fact.

Any two states and scopes are comparable when state, scope, context, and completeness differences are explicit, including partial versions, cross-instrument comparisons, different languages or territorial scopes, and enacted versus hypothetical states.
No canonical successive version chain is assumed.

Core comparison covers presentation-neutral legal text and structure under stable Provision identity and explicit Provision lineage.
**Diff findings** are first-class observations:

- text insertions, deletions, replacements, and unchanged content within aligned Provisions;
- inserted or unmatched Provisions and removed or unmatched Provisions;
- Provision label or renumbering changes, using opaque adapter-rendered labels without parsing numbering grammar;
- Provision movement or reordering, from version-scoped parent and order;
- split, merge, and successor lineage relations.

Visual formatting, source markup, provenance, editorial status, and other metadata are outside the legal-text delta.

Alignment uses matching Provision identity and explicit Provision lineage only.
Text, position, or label similarity may appear solely as a clearly marked inferred hint and never creates identity or lineage.
Otherwise unmatched content is insertion or deletion.
Renumbering or movement within the same identity is a structural observation; split or merge shows continuing, retired, and new identities with lineage rather than plain insert and delete.

Within aligned Provisions, comparison operates on presentation-neutral structured content blocks: exact legal characters plus paragraph, heading, table, and note structure.
Visual layout and source formatting are ignored.
Whitespace or line-wrapping normalization comes from an explicit, recorded adapter or comparison policy; material text differences are never silently erased.

A Diff result carries the complete comparison over its scope: aligned identity pairs, unmatched Provisions on each side, text and structural or lineage findings, explicit ambiguous or unresolved pairings, unchanged content, scope, policy, provenance, and completeness.
Incomplete evidence or partial coverage is reported as unknown or not covered, never as "no changes".
Presentation may collapse or limit unchanged context without changing the result.

Diff findings remain observations independent of causation.
An optional provenance-bearing explanation layer may link findings to supporting Legal changes, Change operations, Provision lineage, and Temporal assertions, but the core never infers that a particular change caused a difference.

The conceptual workflows are:

- **Between dates** — a Diff of two Point-in-time views at explicit Query positions.
- **Proposal impact** — a Diff of an enacted Point-in-time view against a clearly marked Hypothetical reading of a Proposal version or Proposed changes, never enacted history.
- **Proposal evolution** — comparison of proposal versions or hypothetical proposal readings.
- **Successive change comparison** — a Diff of concrete available states selected around changes, without inventing intermediate versions.
- **Change history** — a separate derived chronological selection of Legal changes and Provision lineage affecting a scope, optionally linked to Diffs; it is not itself a Diff.

Core owns comparison semantics, endpoint and scope selection, Comparison policy, alignment, findings, uncertainty, and provenance and completeness.
Presentation owns side-by-side versus inline layout, context sizing, collapse and expand, word or character highlighting, grouping, navigation, styling, export, and wording.

## Adapter boundary and official sources

A **Legal-system adapter** is an explicit, versioned, provenance-bearing profile and set of mappings, not a commitment to a runtime plugin architecture or schema.
It declares and governs:

- local legal vocabulary and terminology mappings, preserving original terms and labels with many-to-many, partial, and time-aware equivalence notes;
- legal-system structure, addressable unit kinds, allowed nesting and order, and numbering and citation-label conventions;
- citation grammar, rendering and parsing, and external identifier schemes, each assertion typed, scoped, versioned, provenance-bearing, and never replacing core identity;
- temporal and change doctrines, including local change kinds and lineage refinements, calendars, time zones, precision, boundary conventions, proposal stage and outcome labels, editorial-status and official-correction policy, and rules resolving Declared temporal terms into Resolved temporal assertions;
- source parsing and normalisation for official sources, including format extraction, mapping source artefacts to core records, preserving raw source text, and local token normalisation limited to identifier matching;
- comparison policies for presentation-insignificant normalisation;
- local validation rules, plus the adapter's own version and provenance.

Adapters extend or map to the core and must not contradict or silently redefine core concepts.
Original legal terms stay alongside mappings.

The core owns generic legal-document and change primitives and invariants: identity and containment for Legal instrument, Provision, Text version, Legal change, Proposal, and related records; Reference and Citation boundaries; Legal time and Temporal assertion mechanics; generic Change operation and Provision lineage kinds; proposal lifecycle and Enactment link primitives; provenance and editorial status as recorded classifications; Diff semantics and Comparison policy application; and structural and logical conformance validation.

The core never computes legal-system time rules, parses or renders local citations, interprets local structure or numbering, owns local change-kind vocabularies, performs editorial consolidation, or judges substantive legal validity.
Adapters supply interpretation rules, local vocabularies, mappings, and local and source validation.
Core validation stays distinct from adapter and source conformance.
If a local need reveals a missing generic concern, the core is extended generically rather than importing a local term.

Authoritative Text versions, Legal changes, and proposal records are grounded in **Official sources**.
difflaw is not an official publisher.
Point-in-time views, Derived materializations, Hypothetical readings, and Diffs are never authoritative law.

Each authoritative record and each adapter mapping, identifier assertion, and temporal resolution carries provenance:

- the Official source's identity, publisher or Issuing body, and publication reference;
- the exact source artefact as retrieved;
- capture and extraction metadata, with raw source preserved;
- adapter, parser, and normalisation rules with their versions;
- **Editorial status**, such as enacted text, official compiled or consolidated text, revised text, or official correction, without assuming legal effect from presentation;
- links to the originating instrument, Provision, or change.

Source-provided compiled, consolidated, or revised text may enter as a Text version only with explicit editorial status, provenance, scope, and completeness caveats.
It is not a Legal change and does not become difflaw's own editorial consolidation.
**Official corrections** are classified by the adapter as a Legal change or a non-legal correction.
Third-party copies may support provenance or verification but cannot be the sole authority for an authoritative record.
Multiple or conflicting sources and incomplete coverage remain representable; absence from coverage is reported as unknown or incomplete, never as repeal or "no change".

**Coverage** means declared, provenance-backed, model-conformant records for a chosen set of Legal instruments and Legal time range: Text versions and Legal changes with resolvable structure and citations, represented temporal effects, and disclosed gaps.
It does not mean merely possessing a text or claiming legal completeness or currentness.

Brazil is the first target, meaning the first legal-system adapter and first corpus for the first vertical slice.
The Brazilian coverage order is an ingestion and prioritisation roadmap, not a core hierarchy or legal-priority rule: federal Constitution, then federal laws, then state laws, then municipal laws, followed or accompanied by other legal systems through further adapters.
The foundational docs do not commit to specific official sources, file formats, parsers, identifier schemes, or term mappings for Brazil.
Brazilian legal terms stay out of the core glossary; their mapping belongs in separate, versioned Brazilian adapter documentation preserving original Portuguese terms and equivalence and scope notes with provenance.

## Conceptual flow and subsystems

The conceptual flow is:

1. Official legal sources.
2. Legal-system adapter intake and normalisation into provenance-bearing authoritative records: Text versions, Legal changes, and Proposals.
3. Assembly of a Point-in-time view or Hypothetical reading.
4. Diff and optionally Change history.
5. Reader presentation.

A reader starts from a selected Legal instrument or Provision, or a derived code selection, and chooses a comparison workflow.

The subsystems and their responsibilities are:

- **Core domain model** — core objects, identity, invariants, provenance, and temporal, change, and diff semantics.
- **Legal-system adapters** — local vocabulary and mappings, structure and citations, temporal and change doctrines, comparison policies, validation, and source parsing and normalisation.
- **Source intake** — official-source-backed ingestion into provenance-bearing authoritative records; adapter-driven, with no editorial consolidation.
- **Corpus record store** — retention of immutable Text versions, Legal changes, Proposals, mappings, and provenance; no legal semantics of its own.
- **Derived reading services** — selection, Reference resolution, Point-in-time views, Hypothetical readings, and Derived materializations, pinned to inputs and assumptions.
- **Comparison services** — Diffs, Change history, and optional provenance-bearing explanations linking Diff findings to Legal changes.
- **Reader presentation** — interactive navigation, layout, word or character highlighting, context sizing, collapse and expand, export, and wording; owns no comparison or legal semantics.
- **Future machine surfaces** — CLI, API/data service, and dataset or format exports as later alternate consumers of the same core and derived services, never a second semantic path.

Dependency direction:

- Presentation and machine surfaces consume derived reading and comparison services.
- Derived reading and comparison services consume core semantics and adapter rules.
- Source intake writes authoritative records through adapters.
- The store persists records without interpreting them.
- Adapters extend or map to the core and never redefine it.

## Foundational invariants

- Authoritative content lives in immutable Text versions and Legal changes grounded in Official sources; derived readings and Diffs never become authoritative.
- Provision identity is stable, opaque, instrument-scoped, and never derived from labels, paths, or text.
- Temporal semantics use Legal time only; the core never computes adapter-owned legal-system time rules.
- Adapters own legal-system interpretation and mappings without redefining core concepts.
- Every derived reading, comparison, mapping, and temporal resolution carries enough provenance and assumptions to be traced and reproduced.
- Incomplete evidence, conflicts, ambiguity, and coverage gaps are surfaced explicitly, never silently resolved or reported as "no change".
