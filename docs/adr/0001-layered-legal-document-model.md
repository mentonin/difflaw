# Layered model for legal instruments, text versions, changes, and derived views

difflaw models legal code with a legal-system-independent layered model: a **Legal instrument** is the durable identity of an enacted legal act; **Provisions** are its addressable units; **Text versions** hold coherent content states; **Legal changes** are enacted events or effects distinct from amendment instructions, resulting text, and **Diffs**; and **Point-in-time views** and **Diffs** are derived readings. **Proposals** form a separate pre-enactment lifecycle. The core stays textual and documentary, uses plain difflaw terms rather than FRBR or executable-law vocabularies, and does not treat editorial consolidation as a legal change.

This decision rests on legal-document versioning research and standards (Palmirani, 2011; Cross, 2025; Syncopate Lab, 2024; IFLA LRM; ELI; Akoma Ntoso; USLM; legislation.gov.uk), law-as-code and Rules-as-Code research and critique (OECD, 2020; Catala, 2021; Barraclough et al., 2021), legal ontology research (LKIF, LegalRuleML), and temporal-database work. Full citations are in `docs/research/law-as-code-abstractions.md`.

## Considered Options

- **Single-document snapshots or current consolidated text as the model**: rejected because amended law is multitemporal, amendment history is obscured, and partial commencement, concurrent versions, and retroactive changes cannot be represented.
- **Per-provision validity intervals as the sole model**: rejected because intervals are useful below or alongside versions but do not carry legal changes, non-textual effects, or provision identity lineage, and version periods are not necessarily effective dates.
- **Event-sourced amendment history as the sole source of truth**: rejected because applying changes is interpretive and incomplete, and schema/projection costs are high; event sourcing remains an optional implementation pattern behind explicit change records and text versions.
- **Strict FRBR work/expression model**: rejected as difflaw's vocabulary because Work/Expression boundaries are community-dependent and FRBR has no legal-change, validity, commencement, or proposal semantics; FRBR remains an interoperability mapping.
- **Executable rules or law-as-code as the core**: rejected because only part of law is computation-like, formalisation is interpretive, and authority and rule-of-law risks belong to a separate layer; difflaw models text and textual change.

## Consequences

- **Text versions** are immutable content states with scope, source, provenance, and editorial status; **Point-in-time views** and **Diffs** are derived and never presented as authoritative law.
- **Legal changes** can be non-textual, partial, conditional, or incomplete and may have no textual diff; temporal facts need distinct roles such as enactment, publication, **Commencement**, **Applicability**, and **Cessation** (refined by ADR 0006).
- **Provision identity** is separate from citation labels and requires explicit lineage for renumbering, split, join, move, repeal, and re-enactment.
- **Proposals** stay on a separate lifecycle and cannot become enacted history without a **Legal change**.
- **Editorial consolidation, revision, and commentary** stay outside the core's legal-change model; provenance and editorial status remain visible where source text is captured.
