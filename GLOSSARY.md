# difflaw

Core domain language for reading legal code as textual diffs. Terms describe legal-system-independent concepts; legal-system-specific vocabulary belongs to adapters. In the product tagline, "legal code" means the body of legal text under a **Legal system**, not a core object; legal-system labels such as *código* map to **Legal instrument** through adapters.

## Language

**Legal system**:
A legal order whose legal instruments difflaw models, such as Brazilian law; legal systems may nest.
_Avoid_: Jurisdiction

**Legal-system adapter**:
The explicit, versioned, provenance-bearing mapping between a **Legal system**'s local vocabulary, structure, citations, identifiers, temporal and change doctrines, source parsing/normalisation, and validation rules and the legal-system-independent core; it extends or maps to the core without redefining it.
_Avoid_: Jurisdiction schema, plugin

**Legal instrument**:
The durable identity of an enacted legal work across its text history; titles, numbers, and external identifiers are labels or mappings, not identity.
_Avoid_: Work, resource, document, law, code, corpus

**Provision**:
An addressable structural or normative unit within a **Legal instrument**, recursively nested in an ordered tree and identified independently of its citation label, path, content, and placement.
_Avoid_: Article, section, component, fragment

**Provision lineage**:
Explicit, directed, provenance-bearing continuity relations between **Provisions** across **Text versions** — split, merge, or successor (re-enactment, transfer, recodification) — distinct from citation labels and structural placement; same-identity transitions carry no lineage edge.
_Avoid_: History, ancestry, mapping

**Citation**:
An adapter-defined human-readable way of naming a **Legal instrument** or **Provision**, such as its label or path; it may change across **Text versions** and is not identity.
_Avoid_: Identifier, canonical identifier, reference

**Reference**:
A structured pointer to a **Legal instrument**, **Provision**, subtree, ordered range, or inline text locality, optionally qualified by version or time and carrying raw citation text or resolution provenance.
_Avoid_: Citation, link, ID

**Selection**:
The scope a reader asks to read, expressed as a **Legal instrument**, a **Provision** subtree, or a derived selection; resolving it yields an explicit scope or an ambiguous or unresolved result, never a silent candidate choice.
_Avoid_: Query, lookup

**Text version**:
A coherent, immutable authoritative text state of a **Legal instrument** or explicitly bounded part, carrying its scope, source, provenance, and editorial status; it is content, not a file format and never a derived materialization from **Legal changes**.
_Avoid_: Expression, snapshot, document version, synthetic version

**Point-in-time view**:
A derived reading of legal text at an explicit **Query position**, assembled from **Text versions** and **Legal changes**, carrying its sources, assumptions, and completeness; it is not itself authoritative law, and even a materialized or cached reading never becomes a **Text version**.
_Avoid_: Snapshot, current version, as-of version

**Derived materialization**:
A coherent text state computed from **Text versions** and **Legal changes** for a **Point-in-time view**, pinned to its inputs and assumptions; it may be stored or cached but is never a **Text version** or authoritative law.
_Avoid_: Snapshot, synthetic version, computed version

**Legal time**:
The time axis of legal facts and effects — enactment, publication, **Commencement**, **Applicability**, and **Cessation** — as distinct from when difflaw captured or recorded a source.
_Avoid_: Transaction time, system time, timestamp

**Commencement**:
The **Legal time** at which a **Legal change** or **Legal instrument** begins to have legal force.
_Avoid_: Effective date, entry into force

**Cessation**:
The **Legal time** at which a **Legal change**, **Legal instrument**, or **Provision**'s legal effect ends.
_Avoid_: Repeal date, expiry

**Applicability**:
The **Legal time** conditions under which a **Text version**, **Provision**, or **Legal change** governs situations, distinct from **Commencement** and possibly retroactive or conditional.
_Avoid_: Validity, effective time

**Temporal assertion**:
A provenance-bearing statement of a **Legal time** fact with a role (such as enactment, publication, **Commencement**, **Applicability**, or **Cessation**), value, certainty or condition qualifier, and resolution state; values may be dates, intervals, unknown, or adapter-owned relative terms.
_Avoid_: Date field, timestamp

**Declared temporal term**:
A source-stated temporal rule or date attached to a **Legal change** or **Text version** as written, before adapter resolution.
_Avoid_: Effective date, deadline

**Resolved temporal assertion**:
A **Temporal assertion** produced by adapter-owned effectivity rules from **Declared temporal terms**, carrying its provenance and assumptions; the core never computes it and multiple or conflicting resolutions remain representable.
_Avoid_: Computed date, effective date

**Query position**:
The explicit **Legal time** coordinate and context at which a **Point-in-time view** is taken — including the selected legal instruments, **Provisions**, or derived code selection, plus context such as **Territorial scope** and language; a view parameter, never a property of law.
_Avoid_: As-of date, query date

**Legal change**:
An enacted legal event, relationship, or effect that changes, commences, suspends, repeals, or otherwise affects law, represented as one coherent enacted effect or instruction unit with provenance, targets, temporal qualifiers, optional structured operations, and scope/completeness/certainty/condition qualifiers. It is distinct from amending instruction text, resulting **Text version**, and **Diff**, and its local kinds are adapter-defined.
_Avoid_: Amendment, effect, modification, diff

**Change operation**:
A structured, optional description of an intended textual or structural effect within a **Legal change** or **Proposed change**, such as insert, delete, replace, move, renumber, split, or merge; it records intent and is never authoritative text.
_Avoid_: Patch, edit, command

**Proposal**:
A pre-enactment legislative project with its own identity, immutable versions, and lifecycle, distinct from a **Legal instrument**; it may contain proposed text and **Proposed changes** that do not affect enacted history.
_Avoid_: Bill, draft, amendment

**Proposal version**:
An immutable version state of a **Proposal**, carrying proposed text and **Proposed changes**; distinct from a **Text version** and never part of enacted history.
_Avoid_: Draft version, bill version

**Proposed change**:
A change put forward in a **Proposal** using the generic change-description vocabulary — targets against an explicit base context, optional **Change operations**, and proposed text — living only in the proposal timeline. It does not affect enacted history unless enacted as a **Legal change** via an **Enactment link**; its foreseen impact is not a **Legal change**.
_Avoid_: Amendment, proposed amendment

**Hypothetical reading**:
A derived, clearly marked reading of enacted law with a **Proposal version**'s **Proposed changes** applied for comparison; it is never a **Point-in-time view**, **Text version**, or legal fact.
_Avoid_: Law as if enacted, proposal branch, forked version

**Enactment link**:
An explicit, provenance-bearing link from an enacted **Legal instrument** or **Legal changes** to the originating **Proposal version** and optionally individual **Proposed changes**; it records provenance without conversion or forced one-to-one mapping.
_Avoid_: Conversion, adoption

**Diff**:
A derived, two-sided comparison between two content states — such as **Text versions**, **Point-in-time views**, **Derived materializations**, **Proposal versions**, or a **Hypothetical reading** — with explicit scope, pinned **Comparison policy**, and provenance. It carries the complete set of **Diff findings** plus completeness and uncertainty information, and is never authoritative text, a **Legal change**, or a legal fact.
_Avoid_: Change, patch, diff record, change log

**Diff finding**:
A derived observation within a **Diff** — such as aligned or unmatched **Provisions**, text differences, label or placement changes, or **Provision lineage** relations — with its scope and resolution or uncertainty state.
_Avoid_: Edit, hunk, operation

**Comparison policy**:
The provenance-bearing, adapter-declared rules pinned to a **Diff** that determine presentation-insignificant normalization such as whitespace or line wrapping and permit inferred alignment hints; it never silently suppresses material text differences.
_Avoid_: Normalization mode, diff algorithm

**Change history**:
A derived chronological selection of **Legal changes** and **Provision lineage** affecting an explicit scope, optionally linked to **Diffs**; it is not itself a **Diff**.
_Avoid_: Version chain, changelog, version history

**Issuing body**:
The institution that formally adopts or issues a **Legal instrument** or **Proposal**.
_Avoid_: Authority, agent

**Territorial scope**:
The territory in which a **Legal instrument** applies.
_Avoid_: Jurisdiction, extent

**Official source**:
An official publication or record that supports the provenance of a **Text version** or **Legal change**.
_Avoid_: Source, document

**Editorial status**:
The provenance-bearing classification of how a **Text version** or source artefact is published — such as enacted text, official compiled or consolidated text, revised text, or official correction — determined by the **Legal-system adapter** and distinct from legal effect.
_Avoid_: Legal status, validity

**Official correction**:
A source-backed official correction to legal text, distinct from editorial revision; the legal-system mapping decides whether it is a **Legal change** or a non-legal correction.
_Avoid_: Editorial revision, typo fix

**Coverage**:
The declared, provenance-backed extent to which difflaw holds **Text versions** and **Legal changes** for a selected set of **Legal instruments** and **Legal time** range, including known gaps and incomplete or unconformant records; coverage is never a legal status or a guarantee of completeness.
_Avoid_: Completeness, corpus
