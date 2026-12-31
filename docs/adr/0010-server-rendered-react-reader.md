# Server-rendered React reader over a JSON API

difflaw's reader is a React 19 application with server-side rendering on Node (using React Router framework mode initially) in `apps/reader`. It consumes a versioned JSON API exposed by a thin Fastify server in `apps/server`, whose responses come from the derived reading and comparison services. The reader owns layout, navigation, side-by-side versus inline presentation, context sizing, collapse and expand, word or character highlighting, export controls, and wording; it contains no legal semantics, no diff alignment, no temporal rules, no adapter logic, and no storage access. URLs encode the selected scope, `Query position`, workflow, and options so readings and comparisons are shareable and reproducible. The API always returns the complete service result; presentation may collapse or limit visible context but cannot drop findings from the underlying result.

This implements the presentation boundary in `docs/architecture.md` and ADR 0007 and the presentation technology choice in `docs/implementation-plan.md`.

## Considered Options

- **Server-rendered HTML without a separate API (server templates + minimal scripts)**: simple and fast for basic pages, but makes rich interactive reading, highlighting, comparison navigation, and future alternate consumers harder without creating a second semantic layer.
- **Client-side single-page application only**: flexible interaction, but weakens initial render, link sharing, and progressive access for long legal texts, and pushes more assembly work into the browser.
- **Desktop application**: not aligned with the reading-first public use case and adds distribution and update overhead before the model is proven.
- **Putting diff, view, or temporal computation in the reader or API framework**: convenient for interactive latency, but collapses presentation and comparison semantics and violates the architecture rule that presentation owns no comparison or legal semantics.
- **Folding the reader into the service packages or calling the database directly from the UI**: removes an interface but couples presentation to storage and adapters, making future CLI, dataset, and API surfaces harder to keep on one semantic path.

## Consequences

- The reader is shareable and accessible on first response while still supporting interactive reading through React.
- The JSON API is a reusable first machine-consumable surface for future CLI, exports, or data services; those surfaces consume the same reading and comparison services rather than reimplementing semantics.
- `apps/reader` depends only on `packages/api-contract`; architecture tests enforce that it does not import core, adapters, services, or storage.
- API and reader have a versioned transport contract, and API contract tests cover explicit representation of uncertainty, conflicts, coverage gaps, and derivation metadata.
- `apps/server` remains a thin composition root; it may add transport validation, caching headers, and request scoping, but not legal or comparison logic.
- End-to-end Playwright tests cover the reader workflows, URLs, accessibility basics, and presentation-only collapse/highlight behavior.
