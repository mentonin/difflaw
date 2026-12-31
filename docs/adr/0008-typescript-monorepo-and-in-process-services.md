# TypeScript monorepo with in-process subsystem boundaries

difflaw is implemented as a strict TypeScript `pnpm` workspace on Node.js 24 LTS, with `apps/` for deployable entry points and `packages/` for a pure legal-system-independent core, adapter contract, adapters, store, intake, derived reading services, and comparison services. The first deployment is a modular monolith: the subsystems are separate workspace packages with enforced dependency direction, but they run in process rather than as network microservices. A thin Fastify server exposes the JSON API, server-rendered React presentation consumes that API, and source intake runs as an operator CLI or batch job. Adapters are statically registered workspace packages implementing a generic contract, not dynamically loaded plugins.

This implements the technology-free boundaries in `docs/architecture.md` and ADRs 0001–0007, and provides the foundation for the implementation plan in `docs/implementation-plan.md`.

## Considered Options

- **Python for core, adapters, and intake with a separate TypeScript web client**: strong data-processing and PDF/OCR libraries, but splits domain types and validation across two languages, adds cross-language serialization and duplicated test infrastructure, and makes the shared domain contract heavier. PDF/OCR extraction can still run as isolated tools behind an adapter-owned extraction port.
- **Go or Rust for the core and services**: strong binaries and type safety, but the core is a document and comparison library rather than a compute-bound engine, and a separate frontend language would split the shared type model without a matching benefit.
- **Several network microservices from the start** (core API, intake service, store service, comparison service): mirrors the conceptual boxes but adds distributed transactions, versioned service contracts, deployment overhead, and ambiguity about where authoritative records are written before there is an operational reason.
- **Single giant application package or one package per concept**: simpler file tree initially, but the core would accumulate storage, adapter, HTTP, and React dependencies, making the foundational invariant that adapters and presentation do not redefine core semantics hard to audit.
- **Dynamic adapter plugin loading at runtime**: gives up compile-time type checks and reproducible deployments while the adapter contract itself is still a design artifact; a static package per adapter is simpler and equally extensible.

## Consequences

- Domain types and validation are shared across the core, adapters, services, API, and tests; React and Node tooling stay in one language ecosystem.
- `packages/core` must stay free of Node, database, HTTP, framework, and adapter dependencies; its types use explicit legal-time value objects rather than JavaScript `Date` or host timezone behavior.
- Dependency-cruiser and TypeScript project references enforce that adapters depend on the core only through `adapter-contract`, derived services do not import store implementations or specific adapters, and presentation imports only the API contract.
- The modular monolith can be split into separate processes later if operational load requires it, because package interfaces already express the subsystem boundaries; no network boundary is introduced prematurely.
- Adding a legal system means adding an adapter workspace package and registering it at composition roots, not adding branching legal-system logic to the core.
- Heavy PDF/OCR extraction may run as an isolated tool or subprocess behind an adapter extraction port without changing the core contract.
- Repository scaffolding, tooling, and CI are established around the workspace packages before implementation begins, as described in `docs/implementation-plan.md`.
