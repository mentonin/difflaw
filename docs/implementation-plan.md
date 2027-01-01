# difflaw implementation plan

This document turns the conceptual architecture in [`architecture.md`](architecture.md) and ADRs 0001–0007 into a concrete implementation plan.
It chooses the language and runtime, package and service boundaries, storage and record model, presentation approach, provenance and versioning practices, testing strategy, and repository scaffolding.
The decisions that are hard to reverse are recorded in ADRs 0008–0010.

The first slice is deliberately local and small: a command-line reader over a single embedded SQLite database file and a local content-addressed artefact directory.
There is no web server, database service, browser application, authentication layer, or deployment orchestration yet.
The package layout still separates the backend services from the frontend reader behind a transport-neutral client contract, so an HTTP server and web reader can be added later without moving legal semantics or changing the domain model.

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
| Primary language | TypeScript in strict mode, ESM, on Node.js 26 LTS, compiled to JavaScript | [ADR 0008](adr/0008-typescript-monorepo-and-in-process-services.md) |
| Monorepo and package manager | `pnpm` workspace with TypeScript project references; `apps/` and `packages/` | [ADR 0008](adr/0008-typescript-monorepo-and-in-process-services.md) |
| First deployment | One local Node process running the CLI; backend services in-process; no HTTP transport or database daemon | [ADR 0008](adr/0008-typescript-monorepo-and-in-process-services.md) |
| Back/front boundary | Transport-neutral `DifflawClient` contract, pure presentation package, local in-process client for the first slice | [ADR 0010](adr/0010-transport-neutral-client-and-cli-frontend.md) |
| Authoritative storage | Embedded SQLite database file with append-only record tables and insert-only triggers | [ADR 0009](adr/0009-append-only-sqlite-record-store.md) |
| Raw source artefacts | Immutable content-addressed artefact directory keyed by SHA-256 | [ADR 0009](adr/0009-append-only-sqlite-record-store.md) |
| Derived storage | Computed in memory; no persisted derived cache in the first slice | [ADR 0009](adr/0009-append-only-sqlite-record-store.md) |
| Reader presentation | Terminal CLI using pure presentation helpers; React/web reader deferred | [ADR 0010](adr/0010-transport-neutral-client-and-cli-frontend.md) |
| Future web/server surface | Later HTTP client and server implementing the same `DifflawClient` contract | [ADR 0010](adr/0010-transport-neutral-client-and-cli-frontend.md) |
| Tests | Vitest, fast-check, SQLite integration tests against temporary files, adapter conformance and golden fixtures | Section 8 |
| Lint, format, boundaries | Biome, `tsc --build`, dependency-cruiser boundary rules | Section 9 |
| CI | GitHub Actions with unit, SQLite integration, architecture, build, and CLI test jobs; no external services | Section 9 |

Node.js 26 LTS is the initial runtime baseline; upgrades follow active LTS versions and are tested as ordinary changes.
Workspace packages compile TypeScript to JavaScript and declarations with `tsc --build` project references and expose built output through their package entry points; runtime execution does not rely on Node's native TypeScript type stripping.
Exact package versions are pinned in `package.json` and `pnpm-lock.yaml` when implementation starts.

## 3. Repository and package layout

The repository becomes a `pnpm` workspace with explicit backend/frontend separation and dependency direction enforced by TypeScript project references and dependency-cruiser.

```text
apps/
  cli/                    First frontend: reader command-line commands, argument parsing, local composition
  backend-cli/            Operator CLI (`difflaw-backend`): intake and backend operator commands, local composition
packages/
  core/                   Domain types, constructors, invariants, serialization, hashing
  adapter-contract/       Generic LegalSystemAdapter contract and conformance types
  adapters/
    brazil/               `br` adapter 0.1.0 rules, mappings, parsers, validators, policies
  store/                  SQLite authoritative record store, migrations, content-addressed artefact store
  intake/                 Source capture, provenance assembly, ingestion orchestration
  reading/                Selection, reference resolution, Point-in-time views, hypothetical readings
  comparison/             Diffs, Diff findings, Change history, optional explanations
  client-contract/        Transport-neutral DifflawClient interface and request/result DTOs
  local-client/           In-process DifflawClient over the backend services for local use
  presentation/           Pure view-model and terminal rendering helpers; no legal semantics
```

`client-contract` owns the front/back seam.
It exports a `DifflawClient` interface with operations such as listing or resolving a selection, reading a `Point-in-time view`, and producing a `Diff`.
Its DTOs use opaque identifiers, explicit temporal inputs, and complete result metadata including provenance, completeness, conflicts, and derivation warnings.
It has no HTTP, React, database, or core package dependency.
`local-client` implements `DifflawClient` by calling the in-process `reading` and `comparison` services.
Later, an HTTP client can implement the same interface against a server that wraps the same services; the frontend does not change its semantic contract.

The allowed dependency direction is:

```text
apps/cli              -> client-contract, presentation, local-client (composition only)
apps/backend-cli      -> intake, store, adapters/brazil, adapter-contract, core (composition only)
packages/local-client -> client-contract, reading, comparison, store, adapters/*, adapter-contract
packages/presentation -> client-contract
packages/intake       -> core, adapter-contract, store
packages/reading      -> core, adapter-contract
packages/comparison   -> core, adapter-contract, reading (read-only)
packages/store        -> core (serialized types and identifiers only)
packages/adapters/brazil -> core, adapter-contract
packages/adapter-contract -> core
packages/core         -> no workspace, Node, storage, HTTP, or UI imports
```

Rules enforced in CI:

- `core` has no runtime dependency on Node built-ins, databases, HTTP frameworks, or UI libraries.
  It is a pure TypeScript library so it can run in the CLI, services, tests, and future worker or server processes.
- Adapters depend on the core through `adapter-contract` and never import another adapter.
- `reading` and `comparison` never import `store` implementations or adapter-specific packages.
  They receive a generic adapter registry and read records through a narrow record-reader port.
- `store` never imports `reading`, `comparison`, `intake`, or adapters, and never evaluates legal semantics.
- `presentation` depends only on `client-contract` and never imports `core`, `store`, `reading`, `comparison`, or adapters.
- `apps/cli` command code depends on `DifflawClient` and presentation helpers; only its composition root imports `local-client`.
- `apps/backend-cli` is the operator CLI (`difflaw-backend`); only its composition root imports `intake`, `store`, and adapters, and it never imports reader packages (`reading`, `comparison`, `local-client`, `client-contract`, `presentation`).
- No package imports from an `apps/` directory.

Adapters are statically registered workspace packages, not dynamically loaded plugins.
A second legal-system adapter is a new package implementing the same contract; the core and services do not change except to register it at composition boundaries.

## 4. Domain model and invariants in practice

### 4.1 Core representation

`packages/core` defines immutable TypeScript value types and serializable payloads for the core concepts: `Legal instrument`, `Provision` identity and occurrences, structured content blocks, `Reference`, `Citation` boundary, `Text version`, `Temporal assertion`, `Declared temporal term`, `Resolved temporal assertion`, `Legal change`, `Change operation`, `Provision lineage`, `Proposal`, `Proposal version`, `Proposed change`, `Enactment link`, provenance, coverage, validation findings, and the diff vocabulary.

Core values are plain data, never database rows or class hierarchies.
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

The first slice uses one embedded SQLite database file as the canonical store for authoritative records and provenance metadata.
The `records` table stores append-only rows with a common envelope:

- `id`: opaque record identifier;
- `kind`: core record family;
- `schema_version`: payload schema version;
- `payload`: exact JSON text validated by the core codec for that kind and version;
- `content_hash`: SHA-256 of the canonicalized payload for integrity and reproducibility;
- `recorded_at`: capture metadata only, never a legal-time query axis.

Payloads carry exact text as Unicode code points and preserve original characters, whitespace, and labels; no canonicalization or Unicode normalization is applied to legal text.
Canonical JSON is used only for deterministic hashing and equality checks, never to rewrite stored text.
SQLite stores the payload as text; indexing or lookup tables are rebuildable projections, not independent authority.

Relationships that are themselves provenance-bearing or legal facts — `Provision lineage`, `Enactment links`, `Temporal assertions`, external identifier assertions, validation findings — are records or embedded provenance-bearing data as defined by the core model, not mutable join rows.
The store validates only generic persistence concerns: unique record ID, payload presence, schema version, hash integrity, and insert-only behavior.
Legal invariants are validated by `core` and adapter validation before the store accepts a write.

### 5.2 Immutability enforcement

Immutability is enforced in several layers:

- `packages/store` exposes only append and read operations for authoritative records; there is no update or delete method.
- SQLite triggers reject `UPDATE` and `DELETE` on `records` and other authoritative tables.
- Record payloads include schema version and content hash; reads can verify integrity, and corrections append new records with provenance links.
- Migrations are forward-only SQL scripts managed by the store; they add schema or rebuild projections and never rewrite authoritative payloads.
- Corrections and late-arriving facts create new records and new provenance links.

SQLite has no server-side role separation like PostgreSQL, so the first slice relies on the append-only store interface, database triggers, hash verification, and local-file trust.
A future server-side store can add database role privileges and triggers over the same record envelope and interface without changing core semantics.

A partial `Text version` is stored as its own record; absence from it never authorizes a deletion projection.

### 5.3 Derived outputs

Derived outputs are computed in memory by `reading` and `comparison` services and returned to the caller; the first slice does not persist derived caches or `Derived materializations`.
If persistence is added later, derived data must live in a separate database file or disposable cache keyed by hashes of pinned inputs, adapter versions, rule IDs, comparison-policy versions, and service versions.
It must never use authoritative record kinds or identifiers, must never be exposed through the authoritative record store, and must always be safe to delete and recompute.
No code path may expose a `Derived materialization` as a `Text version`.

### 5.4 Source artefacts and provenance

Raw source artefacts are immutable bytes in a content-addressed local directory keyed by SHA-256.
The default local data directory follows XDG conventions: `${XDG_DATA_HOME:-$HOME/.local/share}/difflaw`, containing `difflaw.sqlite` and `artefacts/`, and can be overridden with `DIFFLAW_DATA_DIR`.
The directory is accessed through an artefact-store interface so an object store can be added later without changing provenance records or adapters.
Each capture appends provenance metadata in the database: source identity, publisher or issuing body, publication reference, exact URL or origin, retrieval time, checksum, media type, extraction tooling/version, authenticity or OCR notes, access warnings, and the adapter rule/version that classified it.
An updated source page or new official publication creates a new artefact and capture record; earlier captures remain unchanged.

Authoritative records reference source artefacts and capture provenance through typed provenance values.
Derived outputs carry the provenance of their inputs plus the adapter, policy, and service versions used, so every reading and comparison is reproducible from pinned data.

### 5.5 Schema, adapter, and record versioning

Record payloads carry `schema_version`; adapters carry their own adapter version and rule IDs; comparison policies carry policy IDs and versions.
All three are independently immutable and pinned on records or derived results.

Schema migrations are forward-only SQL files applied in order and recorded in a migration table.
When a record shape changes, core readers support the new version and upcast older payloads in memory; stored payloads are never rewritten.
A compatibility window keeps decoding tests for all supported schema versions.
If an index or projection shape changes, it is dropped and rebuilt from canonical records.
Adapter version changes create new resolutions, parses, classifications, and validations alongside the old ones rather than replacing them.

The SQLite store sits behind the store interface so a future multi-user server can provide a PostgreSQL-backed implementation of the same append-only record envelope when operational needs justify it; the embedded SQLite store remains the default local backend.

## 6. Subsystem implementation

### 6.1 Corpus record store

`packages/store` defines `AuthoritativeRecordStore` (append and read by ID/kind/scan), the local artefact store, and the SQLite implementations with forward-only migrations.
It exposes no legal interpretation, no time rules, and no diff logic.
Integration tests run against temporary SQLite database files and artefact directories, verifying insert-only triggers, hash checks, transactions, migration upgrades, and projection rebuilds.

### 6.2 Source intake

`packages/intake` orchestrates capture, validation, and append-only record creation.
It is adapter-driven: it calls the selected adapter to classify artefacts, extract candidates, resolve declared temporal terms, and validate source conformance, then validates candidates against the core, stores raw artefacts, and appends accepted records with provenance.
Source intake never synthesizes a `Text version` from change instructions, never turns an editorial compilation into enacted text, and never performs editorial consolidation.
Rejected or uncertain candidates remain explicit validation findings or partial/unresolved records rather than being silently dropped or repaired.

The separate operator CLI `difflaw-backend` in `apps/backend-cli` provides explicit intake commands for:
capturing an artefact and its metadata; extracting and validating a capture against an adapter version; inspecting validation findings; and appending validated record sets.
Intake is a batch/local operation, not a public service.
Tests use checked-in fixture artefacts plus synthetic official-source fixtures; CI never depends on live government portals.

### 6.3 Derived reading services

`packages/reading` implements selection, `Reference` resolution, `Point-in-time view` assembly, `Hypothetical reading` assembly, and `Derived materialization` construction over an injected record reader and adapter registry.

The service:

- resolves selected instruments, `Provisions`, and derived selections into an explicit scope;
- expands `Query position` date-only inputs using the pinned adapter boundary and calendar assumptions, recording those assumptions;
- selects authoritative `Text versions` and `Legal changes`, applies adapter-owned effectivity rules through the adapter contract, and preserves conflicts, partiality, suspension, conditions, and unknown states;
- returns statuses, applied and considered changes, sources, assumptions, completeness, and provenance with the reading;
- never writes to authoritative records, never fabricates missing authoritative versions, and marks any computed text state as a `Derived materialization`.

Reading tests cover partial versions, retroactive changes, pending commencement, conflicting same-date changes, missing coverage, unresolved references, and absence-of-evidence cases.
A view that cannot establish repeal reports unknown or not covered, never repealed or "no change".

### 6.4 Comparison services

`packages/comparison` implements `Diff` production, `Diff finding` classification, `Change history`, and optional provenance-bearing explanations.
It consumes content states from `reading` (views, materializations, hypothetical readings) or authoritative `Proposal versions`, aligns only by Provision identity and explicit lineage, applies a pinned `Comparison policy`, and returns the complete comparison result with unchanged content, unmatched provisions, text differences, label and placement observations, lineage relations, ambiguity, completeness, and provenance.
Optional inferred alignment hints are labeled as hints and never create identity or lineage.

The service returns complete results independent of presentation; presentation may collapse or limit visible context without changing the result.
`Change history` is a separate derived result, not a `Diff`, and optional explanations link findings to supporting changes or assertions without inferring causation.

Comparison tests cover renumbering, movement, split and merge, cross-instrument lineage, partial states, unknown coverage, policy-pinned normalization, and material differences that must not be suppressed.

### 6.5 Back/front contract, client, and CLI presentation

`packages/client-contract` defines the complete front/back seam without choosing a transport.
It exposes operation inputs and result DTOs for selection, readings, and comparisons, including provenance, completeness, conflicts, uncertainty, and explicit derived markers.
It does not depend on core, services, storage, or a UI framework.

`packages/local-client` implements `DifflawClient` in process by composing `reading`, `comparison`, the SQLite store, and registered adapters.
It is the only backend-facing package the CLI needs at its composition root.
A future HTTP server will expose the same DTO shapes over a versioned transport, and a future HTTP client will implement `DifflawClient` without moving computation into the frontend.

`packages/presentation` turns contract DTOs into reader view models and terminal output blocks: headings, provision hierarchy, marked text changes, context, provenance/completeness notices, and wording.
It owns layout, context sizing, collapse/expand, visual highlighting, and export formatting, and never aligns provisions, resolves references, applies temporal rules, or drops findings from a comparison result.

`apps/cli` is the first frontend.
It parses arguments, opens the local data directory, composes `local-client`, invokes `DifflawClient` operations, and renders through `presentation`.
It implements the first-slice reading and between-dates comparison workflows — without HTTP, HTML, browser tooling, authentication, routing, server-rendered pages, or deployment infrastructure.
The CLI does not import core, adapters, or backend services outside its composition root.
Reader and operator entry points stay separate: `difflaw` is the reader frontend over `DifflawClient`, while `difflaw-backend` in `apps/backend-cli` is the operator CLI for intake and backend operations, so the reader CLI never needs access to intake or storage.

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
- **Store integration tests:** temporary SQLite files and artefact directories verifying append-only triggers, hash verification, transactions, migration upgrades, and content-addressed artefact immutability.
- **Client contract tests:** local-client request/result DTO validation, complete result metadata, explicit derived markers, and no operation that converts derived results into authoritative records.
- **Presentation and CLI tests:** snapshot tests for terminal reading and diff output using fixture contract results, verifying that presentation preserves every finding and distinguishes derived output; CLI smoke tests run against a temporary data directory.
- **Architecture tests:** dependency-cruiser rules enforce the package graph; a test asserts no Brazilian term or rule ID appears in `packages/core`, no authoritative write port accepts derived kinds, `packages/presentation` depends only on `client-contract`, `apps/cli` does not import backend packages outside its composition root, and `apps/backend-cli` does not import reader packages.
- **Test data hygiene:** official-source fixtures record their capture and licence/provenance metadata; network access to live official sources is excluded from CI.

Browser end-to-end tests, HTTP contract tests, and server deployment tests are deferred until the web transport phase.

## 9. Repository scaffolding, tooling, and CI

Implementation starts by adding root `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `tsconfig.json` project references, `biome.json`, `dependency-cruiser.cjs`, `vitest.config.ts`, `.gitignore` entries for local data directories, and `.github/workflows/ci.yml`.
Each package gets its own `package.json` with explicit dependencies matching the allowed graph and exports only its public surface.
Local use requires only Node.js, `pnpm`, and a writable data directory; no Docker, PostgreSQL, web server, or browser installation is required.

Standard workspace scripts:

- `pnpm lint` and `pnpm format:check` via Biome;
- `pnpm typecheck` via `tsc --build`;
- `pnpm boundaries` via dependency-cruiser;
- `pnpm test` for unit, property, fixture, store, CLI, and architecture tests;
- `pnpm build` for all packages and apps;
- `pnpm db:migrate` and `pnpm db:check` for local SQLite migrations and migration verification;
- `pnpm cli -- ...` for local CLI development.

CI runs format/lint, typecheck, boundary checks, unit/property/golden tests, SQLite integration tests, build, and CLI smoke tests.
CI needs no service containers or external network access.
The migration job verifies fresh migration and upgrade from the previous migration state.

## 10. Delivery sequence

The plan follows the roadmap and keeps the first vertical slice narrow:

1. **Repository scaffolding:** workspace, tooling, CI, SQLite data directory conventions, dependency rules, empty package boundaries.
2. **Core model and serialization:** core types, constructors, validators, canonical encoding/hashing, provenance envelopes, schema versions, property tests.
3. **Adapter contract and `br` `0.1.0` mapping:** contract types, conformance suite, Brazilian rules and fixtures, validator and citation/temporal/policy tests.
4. **SQLite store and artefact store:** append-only schema and triggers, forward-only migrations, local content-addressed artefacts, integration tests.
5. **Source intake:** capture/provenance commands, fixture-backed Brazilian Constitution/ADCT and declared federal-law ingestion, validation findings, coverage declarations; compiled texts and non-authoritative sources remain classified and caveated.
6. **Derived reading:** selection and reference resolution, point-in-time views with statuses/provenance/completeness, derived materializations as non-authoritative outputs.
7. **Comparison:** complete diffs aligned by identity/lineage with pinned comparison policies, then change history and explanations in later roadmap phases.
8. **Local CLI frontend:** transport-neutral client contract, local in-process client, pure presentation package, first-slice reading and between-dates CLI workflows.

Later phases add proposals, machine-consumable surfaces, and eventually an HTTP server with a web reader implementing the existing `DifflawClient` seam over the same backend services.

Each stage lands with its tests, provenance/version behavior, and any ADR updates before the next stage depends on it.
