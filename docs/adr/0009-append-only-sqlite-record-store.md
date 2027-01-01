# Append-only embedded SQLite record store with content-addressed source artefacts

difflaw stores authoritative records in an embedded SQLite database file as an append-only collection of immutable, schema-versioned records. Each authoritative record has an opaque identifier, a core record kind, a payload schema version, a validated payload, a canonical content hash, and capture metadata; legal-time values inside the payload are never replaced by record time. The store interface exposes only append and read operations, and SQLite triggers reject `UPDATE` and `DELETE` on authoritative tables. Raw source artefacts are stored as immutable content-addressed bytes by SHA-256 in a local artefact directory, with capture and provenance metadata recorded in SQLite. Derived results — `Point-in-time views`, `Derived materializations`, `Hypothetical readings`, `Diffs`, `Diff findings`, and `Change history` — are computed in memory by the derived services and are not persisted in the first slice; any future derived cache must live in a separate database file or disposable cache and never as authoritative records or `Text versions`.

This strengthens the immutability, provenance, and derived-versus-authoritative invariants in ADRs 0001 and 0004–0007 and provides the local-first persistence model for `docs/implementation-plan.md`.

## Considered Options

- **PostgreSQL as the initial store**: strong server-side roles, concurrent writes, and JSONB querying, but requires a database service to install, run, migrate, and test before the first slice needs shared multi-user deployment. It remains an appropriate later backend behind the same record-store interface.
- **A serverless or document database service**: flexible payloads, but adds external service administration and credentials while losing easy local single-file operation and transaction control over linked provenance records.
- **An event-sourced log as the sole authority**: event sourcing is an optional implementation pattern behind explicit records, not the model itself; replaying change operations as authority conflicts with ADR 0006 because `Legal changes` and `Change operations` are not authoritative text and may be incomplete or ambiguous.
- **Mutable relational rows with an audit table**: easier to write, but makes supersession and accidental in-place correction the default and undermines the guarantee that records are immutable historical facts.
- **Storing raw source bytes inside the database or overwriting source files on refetch**: keeps one system but bloats backups and risks losing earlier captures; content-addressed artefacts with append-only capture metadata preserve every exact source version.
- **Persisting derived readings and diffs in authoritative tables**: convenient, but risks treating a derived view as a `Text version` and makes it hard to distinguish authority from recomputable output.
- **Git or a plain filesystem as the record store**: good for source text and history of code, but not a transactional queryable store with indexes, integrity checks, or controlled append-only record operations.

## Consequences

- First-slice use requires only Node.js and a writable local data directory: no database daemon, container, or service configuration.
- Authoritative writes are append-only through a store interface with no update or delete operation; corrections, late facts, and new adapter resolutions create new records and provenance links. SQLite triggers and content hashes defend against accidental mutation.
- SQLite lacks server-side role separation, so the first slice relies on the append-only store interface, triggers, hash verification, and local-file trust. A later server deployment can implement the same record envelope over PostgreSQL with role privileges without changing core semantics.
- The store is semantics-free: core and adapter validators enforce legal and structural invariants before persistence, while SQL constraints enforce only generic integrity, identifiers, payload presence, and hashes.
- Raw source artefacts remain exact bytes with retrievable checksums and capture metadata in a configurable directory next to the SQLite file; the artefact-store interface allows an object store later without rewriting records.
- Record payload schema versions, adapter versions, rule IDs, and comparison-policy versions are immutable and independently pinned; readers upcast older payloads in memory, and indexes or projections are rebuildable.
- Structured content preserves exact legal characters and whitespace; canonical JSON is used only for hashing and equality, never to normalize stored legal text.
- SQLite triggers and migration behavior must be part of the initial scaffolding and integration tests rather than added after data exists.
