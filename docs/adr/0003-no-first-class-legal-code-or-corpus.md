# No first-class legal code or corpus entity in the core

difflaw's core has no first-class `LegalCode` or `Corpus` entity. It models individual **Legal instruments** and treats code-wide or corpus-wide reading and **Diffs** as derived selections/views with explicit selection criteria, provenance, and completeness flags; legal-system labels such as *código* or "Code" map to **Legal instrument** through adapters. Enacted codes, mixed-authority compilations, editorial consolidations, and research corpora have materially different legal statuses and are not one universal object.

This decision rests on primary legal sources and standards research: "code" is a single instrument in Brazil and positive-law U.S. Code titles, a mixed-authority compilation in the U.S. Code as a whole, a multi-instrument container in France, and editorial or documentary consolidation in Planalto, Légifrance, EUR-Lex, and the UK; standards model collections separately from works or as temporal aggregates (Akoma Ntoso, ELI, LexML, FRBRoo); legal corpus research treats corpora as purpose-built samples; and production whole-code change tools are derived views over instrument/provision records. Full citations are in `docs/research/legal-code-corpus-model.md`.

## Considered Options

- **Legal code as a distinct instrument type**: rejected because "code" is not universal; where a jurisdiction enacts a code as one act it is an ordinary **Legal instrument** with an adapter-local type or title, while other codes are collections or compilations.
- **Editorial consolidated code as a first-class object**: rejected because consolidation and revision have heterogeneous legal effect, vary by publisher, and would make a presentation or editorial artefact a legal object contrary to difflaw's non-goals.
- **First-class collection or corpus object**: deferred, not adopted now. If a concrete requirement appears for versioned membership, collection-level metadata, interstitial text, or official code-edition provenance, add a separate `Collection` container with membership periods, ordering, criteria, provenance, and mixed-authority flags — never a `Code` or `Corpus` subtype of **Legal instrument**.

## Consequences

- Authority stays attached to instruments, versions, provisions, and changes; code-wide views must show their selection boundaries and cannot imply one homogeneous legal status.
- Enacted consolidations and replacement codes need successor/predecessor relations between instruments so views can cross recodification boundaries.
- Code aliases, titles, membership, and display order are adapter or view configuration.
