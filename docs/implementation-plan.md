# difflaw implementation plan

This document turns the conceptual architecture in [`architecture.md`](architecture.md) and ADRs 0001–0007 into a concrete implementation plan.
It chooses the language and runtime, package and service boundaries, storage and record model, presentation technology, provenance and versioning practices, testing strategy, and repository scaffolding.
The decisions that are hard to reverse are recorded in ADRs 0008–0010.

The conceptual model remains authoritative over this plan.
If the plan and [`architecture.md`](architecture.md), [`GLOSSARY.md`](../GLOSSARY.md), or an existing ADR disagree, the conceptual documents win and the plan changes.

## 1. Fixed constraints

The implementation must preserve the following constraints from the foundational design:

- **Authoritative records are immutable.** `Text versions`, `Legal changes`, `Proposals`, `Proposal versions`, `Proposed changes`, `Enactment links`, mappings, and provenance are append-only records.
  Corrections, late-arriving facts, and new adapter resolutions create new records; they never update or delete earlier ones.
- **Derived outputs are never authoritative.** `Point-in-time views`, `Derived materializations`, `Hypothetical readings`, `Diffs`, `Diff findings`, and `Change history` live only in derived services or disposable derived storage.
  No API or persistence path may promote one into a `Text version`, `Legal change`, or other authoritative record.
- **The core is legal-system-independent.** `packages/core` contains no Brazilian vocabulary, source-specific identifiers, parsing, calendars, or effectivity rules.
  Legal-system adapters map local law onto the core through a generic adapter contract and may not redefine core types or invariants.
- **Legal time is not record time.** Issuance, publication, `Commencement`, `Applicability`, and `Cessation` are modeled legal facts.
  Capture and creation timestamps are provenance metadata only and are never query coordinates.
- **The core never computes adapter-owned doctrine.** `Declared temporal terms`, citation parsing and rendering, structure rules, local change kinds, comparison policies, and editorial classifications are adapter-owned and pinned by adapter and rule version.
- **Uncertainty stays representable.** Partial coverage, unresolved or ambiguous references, missing sources, contested classifications, multiple temporal resolutions, and conflicts are normal data states, not errors to be silently resolved.

## 2. Technology choices at a glance

| Area | Choice | Recorded in |
| --- | --- | --- |
| Primary language | TypeScript in strict mode, ESM, on Node.js 24 LTS | [ADR 0008](adr/0008-typescript-monorepo-and-in-process-services.md) |
| Monorepo and package manager | `pnpm` workspace with TypeScript project references; `apps/` and `packages/` | [ADR 0008](adr/0008-typescript-monorepo-and-in-process-services.md) |
| Service boundaries | Modular monolith: pure core and service packages, one HTTP server, one reader server, batch intake CLI; no inter-package network calls | [ADR 0008](adr/0008-typescript-monorepo-and-in-process-services.md) |
| Authoritative storage | PostgreSQL 18+, append-only `records` schema with generic immutable record envelopes | [ADR 0009](adr/0009-append-only-postgres-record-store.md) |
| Raw source artefacts | Immutable content-addressed artefact store keyed by SHA-256, initially a filesystem volume behind an interface | [ADR 0009](adr/0009-append-only-postgres-record-store.md) |
| Derived storage | Separate `derived` schema and cache tables keyed by pinned input and rule hashes; always rebuildable and disposable | [ADR 0009](adr/0009-append-only-postgres-record-store.md) |
| HTTP surface | Fastify JSON API in `apps/server`, versioned contract, server-side orchestration only | [ADR 0010](adr/0010-server-rendered-react-reader.md) |
| Reader presentation | React 19 with server-side rendering in `apps/reader`, consuming the JSON API | [ADR 0010](adr/0010-server-rendered-react-reader.md) |
| Tests | Vitest, fast-check, Playwright, Postgres integration tests, adapter conformance and golden fixtures | Section 8 |
| Lint, format, boundaries | Biome, `tsc --build`, dependency-cruiser boundary rules | Section 9 |
| CI | GitHub Actions with unit, integration, architecture, build, and end-to-end jobs | Section 9 |

Node.js 24 LTS is the initial runtime baseline; upgrades follow active LTS versions and are tested as ordinary changes.
Exact package versions are pinned in `package.json` and `pnpm-lock.yaml` when implementation starts.

## 3. Repository and package layout

The repository becomes a `pnpm` workspace with explicit dependency direction enforced by TypeScript project references and dependency-cruiser.

```text
apps/
  server/                 HTTP JSON API; composition root for services and adapters
  reader/                 Server-rendered React reader; calls the JSON API only
  intake-cli/             Batch and operator CLI for source capture and ingestion
packages/
  core/                   Domain types, constructors, invariants, serialization, hashing
  adapter-contract/       Generic LegalSystemAdapter contract and conformance types
  adapters/
    brazil/               `br` adapter 0.1.0 rules, mappings, parsers, validators, policies
  store/                  Authoritative record interfaces, Postgres schema/migrations, derived cache
  intake/                 Source capture, artefact store, provenance assembly, ingestion orchestration
  reading/                Selection, reference resolution, Point-in-time views, hypothetical readings
  comparison/             Diffs, Diff findings, Change history, optional explanations
  api-contract/           Versioned HTTP request/response schemas and generated client types
scripts/                  Repo-level checks, fixture maintenance, local database bootstrap
```

The allowed dependency direction is:

```text
apps/reader        -> packages/api-contract
apps/server        -> packages/api-contract, reading, comparison, adapter-contract, adapters/*
apps/intake-cli    -> intake, adapters/*, store, adapter-contract
packages/intake    -> core, adapter-contract, store
packages/reading   -> core, adapter-contract
packages/comparison -> core, adapter-contract, reading (read-only)
packages/store     -> core (serialized types and identifiers only)
packages/adapters/brazil -> core, adapter-contract
packages/adapter-contract -> core
packages/core      -> no workspace, Node, storage, HTTP, or React imports
```

Rules enforced in CI:

- `core` has no runtime dependency on Node built-ins, databases, HTTP frameworks, or UI libraries.
  It is a pure TypeScript library so it can run in services, tests, CLIs, and future worker processes.
- Adapters depend on the core through `adapter-contract` and never import another adapter.
- `reading` and `comparison` never import `store` implementations or adapter-specific packages.
  They receive a generic adapter registry and read records through a narrow record-reader port.
- `store` never imports `reading`, `comparison`, `intake`, or adapters, and never evaluates legal semantics.
- `apps/reader` never imports `core`, `store`, `reading`, or adapters; it renders the typed API contract.
- No package imports from an `apps/` directory.

Adapters are statically registered workspace packages, not dynamically loaded plugins.
A second legal-system adapter is a new package implementing the same contract; the core and services do not change except to register it at composition boundaries.

## 4. Domain model and invariants in practice

### 4.1 Core representation

`packages/core` defines immutable TypeScript value types and serializable payloads for the core concepts: `Legal instrument`, `Provision` identity and occurrences, structured content blocks, `Reference`, `Citation` boundary, `Text version`, `Temporal assertion`, `Declared temporal term`, `Resolved temporal assertion`, `Legal change`, `Change operation`, `Provision lineage`, `Proposal`, `Proposal version`, `Proposed change`, `Enactment link`, provenance, coverage, validation findings, and the diff vocabulary.

Core values are plain data, never ORM entities or class hierarchies.
Identity-bearing types use opaque branded identifiers minted from cryptographically random UUIDs (UUIDv7 where sortable internal identifiers help storage locality).
Identifiers are never parsed, derived from labels, paths, content, or external identifiers, and never reused.
They are opaque even inside difflaw; only serialization and logging treat them as text.

Legal time values are explicit value objects, not JavaScript `Date` instances.
The core represents dates, partial dates, instants, bounded or open intervals, unknown values, and adapter-owned relative expressions without applying calendar or timezone rules.
Adapters own calendar, timezone, precision, and boundary interpretation; services compare only resolved values under the adapter rules they have pinned.

Constructors and validators in `core` enforce generic invariants before persistence:

- a `Text version` is coherent and immutable, with explicit scope, source references, provenance, and editorial status;
- Provision identity is unique within its `Legal instrument` and occurs at most once in a `Text version` tree;
- same-identity transitions carry no lineage edge, while split, merge, and successor transitions require explicit provenance-bearing lineage;
- a `Legal change` has provenance and target `References`, with optional `Change operations` and explicit unresolved or ambiguous states;
- a `Declared temporal term` is never stored as if it were a `Resolved temporal assertion`;
- a `Proposal` record is never stored in enacted record families;
- `Reference` values preserve raw citation text and resolution state.

Invalid values fail at the construction or validation boundary, not by repairing data.
Collection helpers are total over valid inputs and return explicit validation results for external input.

### 4.2 Adapter contract and Brazilian adapter

`packages/adapter-contract` defines a generic `LegalSystemAdapter` interface with a versioned manifest and pure operations for:

- local vocabulary and instrument-kind mappings;
- addressable structure rules, allowed nesting, citation rendering, and citation parsing into `Reference` candidates with unresolved and ambiguous parts;
- local temporal and change doctrines, including resolution of `Declared temporal terms` to zero or more `Resolved temporal assertions`;
- local change kinds, lineage refinements, proposal stage/outcome mappings, editorial-status classification, and official-correction policy;
- comparison policies identified by ID and version;
- adapter and source validation rules producing structured findings with rule IDs and severity;
- source-artefact classification and extraction hooks that return authoritative-record candidates plus provenance;
- manifest identity: adapter ID, adapter version, rule IDs, and supported capabilities.

The interface cannot return modified core types or bypass core validators.
Adapters transform source material into core candidates and attach adapter/rule provenance; the intake and validation layers invoke generic core validation first, then adapter and source validation.

`packages/adapters/brazil` implements `br` `0.1.0` from [`docs/adapters/brazil/`](adapters/brazil/README.md).
Its mapping tables, rule IDs, citation grammar, temporal rules, editorial/correction policy, comparison policies, and validation rules are data or rule-tagged functions pinned to `br` `0.1.0`.
Changing any mapping or rule produces a new adapter version rather than mutating `0.1.0`.
Heavy extraction tools such as PDF text extraction or OCR run behind an adapter-owned extraction port; the tool name and version are recorded in extraction provenance.

The adapter contract is exercised by a reusable conformance test suite.
Every adapter package must pass core structural conformance, provenance completeness, pinned-version, certainty-preservation, and no-core-redefinition tests before its own golden fixtures run.

## 5. Storage and record model

### 5.1 Authoritative records

PostgreSQL is the canonical store for authoritative records and provenance metadata.
The authoritative schema, `records`, stores append-only rows with a common envelope:

- `id`: opaque record identifier;
- `kind`: core record family;
- `schema_version`: payload schema version;
- `payload`: exact JSON payload validated by the core codec for that kind and version;
- `content_hash`: SHA-256 of the canonicalized payload bytes for integrity and reproducibility;
- `recorded_at`: capture metadata only, never a legal-time query axis.

Payloads carry exact text as Unicode code points and preserve original characters, whitespace, and labels; no canonicalization or Unicode normalization is applied to legal text.
Canonical JSON is used only for deterministic hashing and equality checks, never to rewrite stored text.

Relationships that are themselves provenance-bearing or legal facts — `Provision lineage`, `Enactment links`, `Temporal assertions`, external identifier assertions, validation findings — are records or embedded provenance-bearing data as defined by the core model, not mutable join rows.
The store validates only generic persistence concerns: unique record ID, payload presence, schema version, hash integrity, and insert-only behavior.
Legal invariants are validated by `core` and adapter validation before the store accepts a write.

A rebuildable `projections` schema holds relational indexes and lookup tables derived mechanically from `records` for query performance.
Projections contain no independent authority and may be dropped and rebuilt from `records` at any time.

### 5.2 Immutability enforcement

Immutability is enforced in more than one layer:

- `packages/store` exposes only append and read operations for authoritative records; there is no update or delete method.
- The application database role has `INSERT` and `SELECT` privileges on `records` and no `UPDATE`, `DELETE`, or `TRUNCATE` privilege.
- Database triggers reject `UPDATE` and `DELETE` on authoritative tables as defence in depth.
- Migrations are run by a separate schema-owner role and only add schema or rebuild derived/projection objects; they never rewrite authoritative payloads.
- Corrections and late-arriving facts create new records and new provenance links.

A partial `Text version` is stored as its own record; absence from it never authorizes a deletion projection.

### 5.3 Derived storage

Derived results are stored only in a separate `derived` schema (or returned directly without persistence).
Derived rows are keyed by the hashes of all pinned inputs and rules: record IDs and content hashes, `Query position`, scope/context, adapter versions and rule IDs, comparison policy IDs and versions, and service/schema versions.
They carry derivation metadata and are always safe to delete and recompute.

There are no foreign keys from authoritative records to derived rows, and derived rows never use authoritative record kinds or identifiers.
The derived cache is written through a separate `DerivedResultStore` interface and cannot satisfy authoritative record reads.

`Derived materializations` are stored only as derived results with pinned inputs, assumptions, completeness, and status.
No code path exposes them as `Text versions`.

### 5.4 Source artefacts and provenance

Raw source artefacts are immutable bytes in a content-addressed artefact store keyed by SHA-256, initially a filesystem volume for local development and single-node deployment.
The store interface allows a later S3-compatible object store without changing provenance records or adapters.
Each capture appends provenance metadata: source identity, publisher or issuing body, publication reference, exact URL or origin, retrieval time, checksum, media type, extraction tooling/version, authenticity or OCR notes, access warnings, and the adapter rule/version that classified it.
An updated source page or new official publication creates a new artefact and capture record; earlier captures remain unchanged.

Authoritative records reference source artefacts and capture provenance through typed provenance values.
Derived outputs carry the provenance of their inputs plus the adapter, policy, and service versions used, so every reading and comparison is reproducible from pinned data.

### 5.5 Schema, adapter, and record versioning

Record payloads carry `schema_version`; adapters carry their own adapter version and rule IDs; comparison policies carry policy IDs and versions.
All three are independently immutable and pinned on records or derived results.

Schema migrations are forward-only SQL files applied in order and recorded with checksums.
When a record shape changes, core readers support the new version and upcast older payloads in memory; stored payloads are never rewritten.
A compatibility window keeps decoding tests for all supported schema versions.
If an index needs a new shape, the old projection is dropped and rebuilt from canonical records.
Adapter version changes create new resolutions, parses, classifications, and validations alongside the old ones rather than replacing them.

## 6. Subsystem implementation

### 6.1 Corpus record store

`packages/store` defines `AuthoritativeRecordStore` (append and read by ID/kind/scan), `DerivedResultStore` (get/put/evict cache entries), and the Postgres implementations with SQL migrations.
It exposes no legal interpretation, no time rules, and no diff logic.
Integration tests run against a real PostgreSQL instance, not a mock, and verify insert-only behavior, role privileges, hash checks, projection rebuilds, and migration upgrades.

### 6.2 Source intake

`packages/intake` orchestrates capture, validation, and append-only record creation.
It is adapter-driven: it calls the selected adapter to classify artefacts, extract candidates, resolve declared temporal terms, and validate source conformance, then validates candidates against the core, stores raw artefacts, and appends accepted records with provenance.
Source intake never synthesizes a `Text version` from change instructions, never turns an editorial compilation into enacted text, and never performs editorial consolidation.
Rejected or uncertain candidates remain explicit validation findings or partial/unresolved records rather than being silently dropped or repaired.

`apps/intake-cli` provides explicit operator commands for:
capturing an artefact and its metadata; extracting and validating a capture against an adapter version; inspecting validation findings; and appending validated record sets.
The CLI is a batch tool, not a public service.
Tests use checked-in fixture artefacts plus synthetic official-source fixtures; CI never depends on live government portals.

### 6.3 Derived reading services

`packages/reading` implements selection, `Reference` resolution, `Point-in-time view` assembly, `Hypothetical reading` assembly, and `Derived materialization` construction over an injected record reader and adapter registry.

The service:

- resolves selected instruments, `Provisions`, and derived selections into an explicit scope;
- expands `Query position` date-only inputs using the pinned adapter boundary and calendar assumptions, recording those assumptions;
- selects authoritative `Text versions` and `Legal changes`, applies adapter-owned effectivity rules through the adapter contract, and preserves conflicts, partiality, suspension, conditions, and unknown states;
- returns statuses, applied and considered changes, sources, assumptions, completeness, and provenance with the reading;
- never writes to authoritative records, never fabricates missing authoritative versions, and marks any computed text state as a `Derived materialization`;
- caches only complete derived results under input and rule hashes in `DerivedResultStore` when enabled.

Reading tests cover partial versions, retroactive changes, pending commencement, conflicting same-date changes, missing coverage, unresolved references, and absence-of-evidence cases.
A view that cannot establish repeal reports unknown or not covered, never repealed or "no change".

### 6.4 Comparison services

`packages/comparison` implements `Diff` production, `Diff finding` classification, `Change history`, and optional provenance-bearing explanations.
It consumes content states from `reading` (views, materializations, hypothetical readings) or authoritative `Proposal versions`, aligns only by Provision identity and explicit lineage, applies a pinned `Comparison policy`, and returns the complete comparison result with unchanged content, unmatched provisions, text differences, label and placement observations, lineage relations, ambiguity, completeness, and provenance.
Optional inferred alignment hints are labeled as hints and never create identity or lineage.

The service returns complete results independent of presentation; presentation may collapse or limit visible context without changing the result.
`Change history` is a separate derived result, not a `Diff`, and optional explanations link findings to supporting changes or assertions without inferring causation.

Comparison tests cover renumbering, movement, split and merge, cross-instrument lineage, partial states, unknown coverage, policy-pinned normalization, and material differences that must not be suppressed.

### 6.5 Reader presentation and HTTP surface

`apps/server` is a thin Fastify JSON API and composition root.
It wires adapters, services, and stores, validates requests against `packages/api-contract`, and returns complete service results.
It does not reimplement reading, comparison, provenance, or validation logic.

`apps/reader` is a server-rendered React application using React Router framework mode on Node.
It fetches typed responses through `api-contract`, renders shareable URLs that state the selection, `Query position`, comparison workflow, and options, and owns layout, side-by-side versus inline display, context sizing, collapse/expand, visual highlighting, export, and wording.
It never imports core, adapters, services, or storage and never recomputes legal semantics or omits findings from the underlying result.
Both first-slice workflows — reading text in force and between-dates comparison — are implemented through these interfaces; later proposal and change-history workflows reuse the same pattern.

## 7. Provenance, versioning, and validation in practice

Every write path follows the same sequence:

1. Capture exact source artefact bytes and metadata into the artefact store.
2. Adapter classifies and extracts candidates with adapter and rule IDs.
3. Core validates structural and logical invariants.
4. Adapter and source conformance validation produces findings and coverage information.
5. Accepted records are serialized with common envelope fields, provenance, schema version, and content hash.
6. The store appends records through the insert-only path.

Validation findings are persisted as provenance-bearing records or attached to intake results; they distinguish core structural findings, adapter findings, and source-conformance findings, each with severity and resolving evidence.
Derived services repeat no validation by silently fixing data; they may surface stored findings and unknown states in their outputs.

Adapter upgrades, comparison-policy upgrades, and core payload schema upgrades never mutate existing records.
Tests keep fixtures for older schema and adapter versions and verify deterministic decoding and derivation under pinned versions.

## 8. Testing strategy

Testing is layered so each invariant has the cheapest reliable home:

- **Core unit and property tests (Vitest + fast-check):** identity opacity and uniqueness, immutable constructors, structured content round-trip, reference unresolved states, lineage rules, temporal assertion separation, proposal/enacted separation, and diff finding completeness. Core tests run without Node I/O or database.
- **Adapter contract and golden tests:** a reusable conformance suite plus Brazilian fixtures for vocabulary mappings, structure and citation parse/render round trips, temporal resolution rules, editorial/correction classifications, validation rule IDs, and comparison policies. Golden fixtures pin adapter and rule versions.
- **Reading and comparison golden tests:** deterministic cases built from fixture records covering partial versions, retroactive and delayed effects, ambiguity/conflicts, identity-preserving renumbering/movement, split/merge lineage, hypothetical readings, and incomplete coverage.
- **Store integration tests:** real PostgreSQL with migrations, append-only privileges/triggers, hash verification, projection rebuild, derived-cache eviction and recomputation, and migration from the previous schema version.
- **API contract tests:** request/response schema validation, versioned endpoints, explicit error states for incomplete or conflicting results, and no endpoint that converts derived results into authoritative records.
- **Reader end-to-end tests (Playwright):** first-slice point-in-time reading and between-dates comparison, shareable URLs, deep links, accessibility basics, and presentation collapse/highlight behavior without semantic recomputation.
- **Architecture tests:** dependency-cruiser rules enforce the package graph; a test asserts no Brazilian term or rule ID appears in `packages/core`, no authoritative write port accepts derived kinds, and `apps/reader` has no domain-package imports.
- **Test data hygiene:** official-source fixtures record their capture and licence/provenance metadata; network access to live official sources is excluded from CI.

## 9. Repository scaffolding, tooling, and CI

Implementation starts by adding root `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `tsconfig.json` project references, `biome.json`, `dependency-cruiser.cjs`, `vitest.config.ts`, `playwright.config.ts`, `compose.yaml` for local PostgreSQL, and `.github/workflows/ci.yml`.
Each package gets its own `package.json` with explicit dependencies matching the allowed graph and exports only its public surface.

Standard workspace scripts:

- `pnpm lint` and `pnpm format:check` via Biome;
- `pnpm typecheck` via `tsc --build`;
- `pnpm test` for unit, property, fixture, and architecture tests;
- `pnpm test:integration` for real PostgreSQL integration tests;
- `pnpm test:e2e` for Playwright reader tests;
- `pnpm build` for all packages and apps;
- `pnpm db:migrate` and `pnpm db:check` for local migrations and migration verification.

CI runs format/lint, typecheck, boundary checks, unit/property/golden tests, Postgres integration tests, build, and Playwright tests in separate jobs with dependency caching.
The migration job verifies fresh migration and upgrade from the previous migration state.
Dependabot or equivalent dependency update automation is enabled for runtime and tooling dependencies.

`apps/intake-cli` and local development use the same package interfaces as production; no separate schema or semantic path is introduced for development.

## 10. Delivery sequence

The plan follows the roadmap and keeps the first vertical slice narrow:

1. **Repository scaffolding:** workspace, tooling, CI, local Postgres, dependency rules, empty package boundaries.
2. **Core model and serialization:** core types, constructors, validators, canonical encoding/hashing, provenance envelopes, schema versions, property tests.
3. **Adapter contract and `br` `0.1.0` mapping:** contract types, conformance suite, Brazilian rules and fixtures, validator and citation/temporal/policy tests.
4. **Store and migrations:** append-only PostgreSQL schema, artefact store, projection rebuilds, derived cache, integration tests.
5. **Source intake:** capture/provenance CLI, fixture-backed Brazilian Constitution/ADCT and declared federal-law ingestion, validation findings, coverage declarations; compiled texts and non-authoritative sources remain classified and caveated.
6. **Derived reading:** selection and reference resolution, point-in-time views with statuses/provenance/completeness, derived materializations as non-authoritative outputs.
7. **Comparison:** complete diffs aligned by identity/lineage with pinned comparison policies, then change history and explanations in later roadmap phases.
8. **Reader and API:** first-slice server-rendered reading and between-dates workflows over the JSON API, followed by proposals and machine-consumable surfaces through the same service layer.

Each stage lands with its tests, provenance/version behavior, and any ADR updates before the next stage depends on it.
