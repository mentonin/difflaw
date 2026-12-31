# Legal-system-independent core with legal-system adapters

difflaw separates a legal-system-independent core domain model from legal-system-specific adapters. The core owns generic legal-document and change primitives, stable internal identity, structural containment, version and time mechanics, change relations, references, provenance, and conformance invariants; adapters own local vocabulary, structure and numbering conventions, citations, identifier schemes and external identifiers, effective-date and change doctrines, source parsing and normalisation, and local validation. Adapters extend or map to the core without contradicting its definitions, and mappings and external identifiers remain explicit, versioned, provenance-bearing data rather than core identity.

This decision is grounded in layered legal-document standards and profiles (ELI, AKN4EU, LegalRuleML), legal ontology and modularity research (LKIF, ELTS, Gruber, Scherp et al.), interoperability frameworks (EIF, SEMIC Core Vocabularies, NIEM), and comparative-law evidence on the incongruence of legal concepts across systems. Full citations are in `docs/research/core-adapter-boundary.md`.

## Considered Options

- **Monolithic jurisdiction-specific model** (for example, a Brazilian-only core): simpler initially, but locks difflaw's identity, structure, citation, and temporal vocabulary into one legal system and makes a second system a rewrite; legal concepts do not translate one-to-one across systems.
- **Fully pluggable model with no meaningful shared core**: maximum local freedom, but no shared identity/version/change semantics, no cross-system comparison, incompatible validation, and an unmaintainable mesh of pairwise mappings.

## Consequences

- The core must stay minimal and governed so legal-system-specific terms do not accumulate in it.
- Adapters and mappings become first-class design artefacts with an explicit contract, preserved original legal terms, and their own validation and provenance.
- Core validation is structural and logical, not legal drafting or legal correctness; executable or normative legal semantics are outside the core.
- The core may be extended or mapped to, but adapters may not silently redefine core concepts.
- This decision does not settle the exact core term list, provision granularity, whether versions are stored or derived, or the exact change-kind taxonomy; those belong to the object-model decisions and later tickets.
