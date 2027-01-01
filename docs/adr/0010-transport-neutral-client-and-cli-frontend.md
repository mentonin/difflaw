# Transport-neutral client contract with a CLI frontend first

difflaw separates the backend reading and comparison services from the frontend reader through a transport-neutral `DifflawClient` contract in `packages/client-contract`, with request/result DTOs carrying opaque identifiers, explicit temporal inputs, provenance, completeness, conflicts, uncertainty, and derived markers. The first frontend is a local command-line application in `apps/cli` that uses `packages/presentation` for pure view-model and terminal rendering and `packages/local-client` for an in-process `DifflawClient` implementation over the backend services. The first slice has no HTTP server, browser application, HTML templating, routing, authentication, asset pipeline, or web deployment. A future HTTP server and web reader can implement the same client contract over the same backend services without moving legal semantics or changing the domain model.

This implements the presentation boundary in `docs/architecture.md` and ADR 0007 while deferring web transport as described in `docs/implementation-plan.md`.

## Considered Options

- **Fastify JSON API with a server-rendered React reader now**: reuses the future architecture and gives shareable web URLs, but adds HTTP validation, two Node processes, browser/UI tooling, styling, routing, and deployment work before the first reading workflows are proven.
- **Client-side web application now**: flexible interaction, but requires a web build and API surface immediately and introduces browser-facing state and packaging concerns unrelated to legal semantics.
- **CLI importing core, adapters, and services directly with no contract seam**: fastest to hack, but couples the first frontend to backend implementation details and makes a later server/client split a rewrite.
- **One backend package with presentation inline**: avoids a contract initially, but blurs the boundary between legal/comparison semantics and layout/wording, contrary to the foundational architecture.
- **Desktop application**: provides a richer UI, but adds packaging, update, and windowing complexity before the reading/comparison model is validated.

## Consequences

- The first slice is exercised through a local CLI over SQLite and local artefacts; it needs no server process, database daemon, browser, or deployment environment.
- `packages/client-contract` has no dependency on core, services, storage, HTTP, or UI frameworks; `packages/local-client` maps between its DTOs and backend service results.
- `packages/presentation` depends only on the client contract and owns layout, context sizing, collapse/expand, visual highlighting, and wording without resolving references, aligning provisions, applying temporal rules, or dropping findings.
- `apps/cli` depends on `DifflawClient` and presentation helpers; only its composition root imports `local-client`. It never imports core, adapters, or backend services directly.
- A later HTTP transport can reuse the same DTO shapes and service layer; the web frontend can replace or supplement the CLI without changing backend semantics.
- Browser end-to-end tests, HTTP contract tests, and deployment tooling are deferred until a web transport exists; the first slice uses CLI snapshots, smoke tests, and contract tests.
