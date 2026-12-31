# Append-only PostgreSQL record store with content-addressed source artefacts

difflaw stores authoritative records in PostgreSQL as an append-only collection of immutable, schema-versioned records. Each authoritative record has an opaque identifier, a core record kind, a payload schema version, a validated payload, a canonical content hash, and capture metadata; legal-time values inside the payload are never replaced by record time. The application database role can insert and read authoritative records but cannot update, delete, or truncate them, and database triggers reject mutation as defence in depth. Raw source artefacts are stored as immutable content-addressed bytes by SHA-256 in an artefact store (initially a filesystem volume behind an interface), with capture and provenance metadata recorded separately. Derived results — `Point-in-time views`, `Derived materializations`, `Hypothetical readings`, `Diffs`, `Diff findings`, and `Change history` — live only in a separate disposable `derived` schema or in service responses, keyed by hashes of pinned inputs and adapter/policy/service versions, never in authoritative record tables and never as `Text versions`.

This strengthens the immutability, provenance, and derived-versus-authoritative invariants in ADRs 0001 and 0004–0007 and provides the persistence model for `docs/implementation-plan.md`.

## Considered Options

- **SQLite or an embedded single-file database**: simple locally, but weaker concurrent-write and operational story for a growing corpus, and less natural separation of roles, schemas, and future multi-user deployment.
- **A document database alone**: flexible payloads and good JSON handling, but weaker relational querying, constraints, and transactional migration control for linked provenance records.
- **An event-sourced log or append-only change log as the sole authority**: event sourcing is an optional implementation pattern behind explicit records, not the model itself; replaying change operations as authority conflicts with ADR 0006 because `Legal changes` and `Change operations` are not authoritative text and may be incomplete or ambiguous.
- **Mutable relational rows with an audit table**: easier to write, but makes supersession and accidental in-place correction the default and undermines the guarantee that records are immutable historical facts.
- **Storing raw source bytes inside the database or overwriting source files on refetch**: keeps one system but bloats backups and risks losing earlier captures; content-addressed artefacts with append-only capture metadata preserve every exact source version.
- **Caching derived readings and diffs in the same tables as authoritative records**: convenient, but risks treating a derived view as a `Text version` and makes it hard to distinguish authority from recomputable output.
- **In-place payload migrations**: reduces read-path upcasting code, but rewrites authoritative records under a new interpretation and destroys reproducibility under pinned adapter and schema versions.

## Consequences

- Authoritative writes are append-only through a store interface with no update or delete operation; corrections, late facts, and new adapter resolutions create new records and provenance links.
- The store is semantics-free: core and adapter validators enforce legal and structural invariants before persistence, while SQL constraints enforce only generic integrity, identifiers, payload presence, and hashes.
- PostgreSQL unifies authoritative records, provenance metadata, and derived cache entries in one operational store, while dependency rules and schema boundaries prevent derived data from being exposed as authoritative.
- Raw source artefacts remain exact bytes with retrievable checksums and capture metadata; the artefact store can move from a filesystem volume to S3-compatible storage without rewriting records.
- Record payload schema versions, adapter versions, rule IDs, and comparison-policy versions are immutable and independently pinned; readers upcast older payloads in memory, and projections and derived caches are rebuildable.
- Structured content preserves exact legal characters and whitespace; canonical JSON is used only for hashing and equality, never to normalize stored legal text.
- Database roles, triggers, migrations, and integration tests must be part of the initial scaffolding rather than added after data exists.
