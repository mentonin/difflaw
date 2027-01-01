# TypeScript monorepo with in-process subsystem boundaries

difflaw is implemented as a strict TypeScript `pnpm` workspace on Node.js 26 LTS, with `apps/` for deployable entry points and `packages/` for a pure legal-system-independent core, adapter contract, adapters, embedded store, intake, derived reading services, comparison services, a transport-neutral client contract, and presentation helpers. TypeScript is compiled to JavaScript with `tsc` project references; workspace packages expose built JavaScript and declarations, and runtime execution does not rely on Node's native TypeScript type stripping. The first deployment is a single local CLI process using a modular monolith: the subsystems are separate workspace packages with enforced dependency direction, but they run in process with no network microservices, HTTP server, or database daemon. Adapters are statically registered workspace packages implementing a generic contract, not dynamically loaded plugins.

This implements the technology-free boundaries in `docs/architecture.md` and ADRs 0001–0007, and provides the foundation for the implementation plan in `docs/implementation-plan.md`.

## Considered Options

- **Python for core, adapters, and intake with a separate TypeScript web client**: strong data-processing and PDF/OCR libraries, but splits domain types and validation across two languages, adds cross-language serialization and duplicated test infrastructure, and makes the shared domain contract heavier. PDF/OCR extraction can still run as isolated tools behind an adapter-owned extraction port.
- **Go or Rust for the core and services**: strong binaries and type safety, but the core is a document and comparison library rather than a compute-bound engine, and a separate frontend language would split the shared type model without a matching benefit.
- **Several network microservices from the start** (core API, intake service, store service, comparison service): mirrors the conceptual boxes but adds distributed transactions, versioned service contracts, deployment overhead, and ambiguity about where authoritative records are written before there is an operational reason.
- **Single giant application package or one package per concept**: simpler file tree initially, but the core would accumulate storage, adapter, client, and presentation dependencies, making the foundational invariant that adapters and presentation do not redefine core semantics hard to audit.
- **Dynamic adapter plugin loading at runtime**: gives up compile-time type checks and reproducible deployments while the adapter contract itself is still a design artifact; a static package per adapter is simpler and equally extensible.
- **Web server and browser frontend for the first slice**: workable later, but adds transport, browser, styling, asset, and deployment concerns before the legal model is proven and without changing the semantic needs of the first reading workflows.

## Consequences

- Domain types and validation are shared across the core, adapters, services, client contract, and presentation in one language ecosystem; the first frontend is a CLI, not a web application.
- `packages/core` must stay free of Node, database, HTTP, framework, and adapter dependencies; its types use explicit legal-time value objects rather than JavaScript `Date` or host timezone behavior.
- Dependency-cruiser and TypeScript project references enforce that adapters depend on the core only through `adapter-contract`, derived services do not import store implementations or specific adapters, presentation imports only the client contract, and the CLI reaches backend packages only through its local-client composition root.
- The modular monolith can remain a local CLI or later gain an HTTP transport and web reader because package interfaces already express the subsystem boundaries; no network boundary is introduced prematurely.
- Adding a legal system means adding an adapter workspace package and registering it at composition roots, not adding branching legal-system logic to the core.
- Heavy PDF/OCR extraction may run as an isolated tool or subprocess behind an adapter extraction port without changing the core contract.
- Repository scaffolding, tooling, and CI are established around the workspace packages before implementation begins, as described in `docs/implementation-plan.md`.
