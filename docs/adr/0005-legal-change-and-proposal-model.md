# Legal change and proposal model

difflaw models every enacted legal effect with one extensible **Legal change** record: a coherent enacted effect or instruction unit carrying provenance, target **References**, optional structured **Change operations**, and scope/completeness/certainty/condition qualifiers, with local change-kind vocabularies owned by adapters rather than a closed core taxonomy. Structured operations record intended effect only; resulting **Text versions** are authoritative and **Diffs** are derived, while **Provision lineage** uses explicit provenance-bearing `split`, `merge`, and `successor` links for new-identity transitions. **Proposals** live on a separate lifecycle of immutable **Proposal versions** with first-class **Proposed changes** and explicit **Enactment links** into enacted history, never as forked or converted enacted versions.

This elaborates ADRs 0001, 0002, and 0004 using the legal-document standards and law-as-code research in `docs/research/` (Palmirani's modification taxonomy and consolidation analysis; Akoma Ntoso `textualMod` operations and incomplete/exclusion flags; ELI `changes`/`amends` versus editorial `corrects`/`consolidates`; USLM instruction/action model; ELI-DL and Akoma Ntoso bill/proposal structures; temporal-database and event-sourcing findings).

## Considered Options

- **Closed core taxonomy of change kinds** (enactment, amendment, repeal, suspension, veto, restoration as core types): rejected because legal doctrines are local and incongruent across legal systems, and non-textual or hybrid effects would constantly stretch the enumeration. The core keeps a generic record and structural effects; adapters own legal kind labels and mappings.
- **One Legal change per amending instrument, or a hierarchical change-set container**: rejected because one instrument commonly makes many changes to different targets, provenance needs to point at the specific instruction unit, and grouping by source instrument is derivable without a core container.
- **Required or authoritative structured operations**: rejected because many legal changes are non-textual, incomplete, conditional, or ambiguous, and applying instructions is interpretive. Operations stay optional intent, the Text version stays authoritative, and conflicts resolve in favour of the Text version with provenance.
- **Free-text instruction only, without structured operations**: rejected because legal-system-independent targeting and comparison need a small shared vocabulary for structural/textual effects while preserving raw instruction text in the amending instrument's own Provisions.
- **Proposals as branches or forked Text versions of Legal instruments, or converting a Proposal in place on enactment**: rejected because proposals are not enacted law, would contaminate enacted history, and enactment may be partial, altered, or many-to-many. Proposals get a separate timeline and explicit Enactment links.
- **Inferring provision lineage from labels or text**: rejected per ADR 0004; lineage for new-identity transitions must be explicit and provenance-bearing.

## Consequences

- Adapters must map local change-kind and doctrine vocabularies, lifecycle stage/outcome labels, citation and structure rules, and effective-date/commencement rules onto the generic change, operation, lineage, and lifecycle primitives.
- No consumer may treat structured Change operations, proposal views, or Diffs as authoritative legal text; the Text version remains the authoritative content state.
- Temporal qualifier slots on changes and proposals are filled by the temporal model decision; applicability, completeness, and resolution are never inferred by the core.
- Proposal history remains immutable and separate from enacted history, with Enactment links carrying the provenance between them; proposal-vs-enacted comparison is a Diff.
