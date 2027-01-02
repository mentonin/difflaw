# difflaw

**Read legal code as textual diffs.**

## Status

difflaw is at an early walking-skeleton stage.
The repository holds the foundational design documentation and an implementation plan, the pnpm workspace and CI guardrails, and the first end-to-end reading path over a checked-in synthetic Brazilian constitutional fixture: staged local official-source intake (`difflaw-backend capture`, `validate`, `findings`, `append`) into an append-only SQLite authoritative record store and content-addressed artefact store, a derived `Point-in-time view` reading service, the transport-neutral client contract, pure terminal presentation, and the `difflaw read` CLI workflow.
Intake preserves capture provenance, adapter classification and validation findings, editorial status and correction classifications, partial candidates, and source artefact immutability without live network fetching.
It also supports adapter-owned Brazilian citation parsing and rendering, alias, range, and annex-qualified Provision selection, and `--provision` narrowing with explicit ambiguity and unresolved errors.
Live official-source fetching, `Legal changes`, between-dates `Diffs`, proposals, and the other roadmap workflows are not implemented yet.
The roadmap below describes planned scope, not current capability.
difflaw is unreleased, so breaking changes to code, record schemas, adapter versions, and CLI shapes are expected as the design lands.

## Vision

difflaw aims to make law legible across time.
It will let a reader see what legal text said at a chosen point in time, what changed between two points in time, what a proposal would change against enacted text, and how a provision reached its current form.

"Legal code" in this tagline means the body of legal text under a legal system, not a core object in difflaw's model.
difflaw's core domain model is legal-system-independent; legal-system adapters map local vocabulary, structure, citations, identifiers, temporal and change doctrines, and sources onto that core.
Brazil is the first target legal system.
The core remains general.

## Who it is for

difflaw is for readers investigating law across time: journalists, legal researchers, lawyers, and engaged citizens.
Legal professionals are users, but they are not the sole design center.
Developers and agents are a secondary, later audience that will consume the same model through future machine-consumable surfaces.

difflaw promises four core jobs:

1. Read the legal text in force at a chosen time.
2. Compare legal text between two times.
3. See what a proposal would change against enacted text.
4. Trace a provision's change history.

## Planned reading workflows

The product names five conceptual reading workflows:

- **Between dates** — compare two point-in-time views of the same legal text.
- **Proposal impact** — compare an enacted point-in-time view with a clearly marked hypothetical reading of a proposal.
- **Proposal evolution** — compare proposal versions or hypothetical readings of a proposal.
- **Successive change comparison** — compare concrete available states selected around changes.
- **Change history** — trace the chronological legal changes and provision lineage affecting a scope.

Only reading the text in force and between-dates comparison belong to the first vertical slice.
The other workflows are planned for later phases.
Proposal impact and proposal evolution arrive with the proposals phase; successive change comparison and change history arrive later.

## Conceptual flow

Official legal sources feed legal-system adapters, which produce provenance-bearing authoritative records: text versions, legal changes, and proposals.
Derived reading services assemble point-in-time views and hypothetical readings from those records.
Comparison services produce diffs and change history.
The reader presents the result.

Every reading or comparison surfaces its scope, inputs, assumptions, provenance, completeness, and uncertainty.
difflaw consumes and attributes official sources; it is not an official publisher.
Derived readings, materializations, hypothetical readings, and diffs never become authoritative law and never replace official sources.

## Non-goals

difflaw is not:

- legal advice or a way to establish legal validity;
- an official publisher or a replacement for official sources;
- a source of case law, jurisprudence, or doctrine;
- a legislative drafting or authoring tool;
- a commentary or annotation platform;
- an editorial consolidation tool beyond recording enacted legal changes as found in official sources.

Editorial consolidation, revision, annotation, and commentary are not legal changes in difflaw's model, and difflaw does not perform editorial consolidation itself.

## Roadmap

The roadmap is date-free and uncommitted.
Its phases are:

1. **Foundational design and documentation** (current phase): domain language, conceptual architecture, decision records, and research.
2. **First vertical slice**: Brazil's federal Constitution, then federal laws; select text, read a point in time, and compare two dates.
3. **Proposals**: proposal impact and proposal evolution.
4. **Broader coverage and generality**: state and municipal law, and additional legal systems through adapters.
5. **Machine-consumable surfaces**: CLI, exports and dataset formats, and an API/data service.

Brazil is the first target, not a core assumption or exclusive long-term scope.
The Brazilian coverage order is an ingestion and prioritisation roadmap, not a core hierarchy or legal-priority rule: federal Constitution, then federal laws, then state laws, then municipal laws.

## Design documentation

- [`docs/architecture.md`](docs/architecture.md) — conceptual architecture: domain model, change and temporal semantics, diff model, adapter boundary, source provenance, and subsystem boundaries.
- [`docs/implementation-plan.md`](docs/implementation-plan.md) — implementation plan: language and runtime, repository and service boundaries, storage and record model, subsystem interfaces, provenance and migration practices, testing, and CI.
- [`docs/presentation.md`](docs/presentation.md) — reader presentation specification for the first-slice proof-of-concept terminal CLI: commands, notice hierarchy, point-in-time reading, between-dates Diff layout, and synthetic examples.
- [`GLOSSARY.md`](GLOSSARY.md) — canonical legal-system-independent domain terms.
- [`docs/adr/`](docs/adr/) — architecture decision records for hard-to-reverse design choices.
- [`docs/adapters/brazil/`](docs/adapters/brazil/README.md) — versioned Brazilian legal-system adapter documentation (`br` `0.1.0`): vocabulary and instrument mappings, structure and citations, temporal and change doctrines, editorial status and official corrections, proposals and comparison policies, and validation.
- [`docs/research/`](docs/research/) — research notes behind the design decisions, plus the legal-document standards survey on the `research/legal-document-standards` branch.

Product implementation currently covers the synthetic-fixture walking skeleton for property-neutral core records, staged local official-source intake with capture provenance, classification, validation findings, partial candidates, and editorial/correction policy, the minimal `br` `0.1.0` extraction/citation parsing and reference-selection slice, append-only local storage, the reading service, and the `read` CLI; live fetching, legal changes, diffs, and proposals remain to be implemented.

## Local data directory

By default, local difflaw data lives in the XDG data directory:
`${XDG_DATA_HOME:-$HOME/.local/share}/difflaw`, containing `difflaw.sqlite`
and `artefacts/`.
Set `DIFFLAW_DATA_DIR` to override the directory.
No default data is written inside the repository; generated local data directories
and SQLite files are ignored by version control.

## License

Copyright 2026 Luiz Georg.

Licensed under the [Apache License, Version 2.0](LICENSE).
See [`LICENSE`](LICENSE) for the full license text.
Apache-2.0 was chosen as a permissive license with an explicit patent grant and clear attribution and notice requirements.
