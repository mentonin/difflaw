# difflaw reader presentation

This document specifies reader presentation for difflaw's first vertical slice: reading a **Point-in-time view** and comparing two dates with a **Diff** through the proof-of-concept terminal CLI.
It applies the presentation boundary in [`architecture.md`](architecture.md) and ADR 0007 with the terminal-CLI-first decision in ADR 0010.
It introduces no new ADR.

Canonical domain terms live in [`GLOSSARY.md`](../GLOSSARY.md).
The conceptual architecture remains authoritative if this specification disagrees with it.

The CLI described here is a proof-of-concept and reference implementation, not production software.
This specification defines basic command and flag interactions; it makes no accessibility constraints or promises.

## Scope and non-promises

The specification covers only the two first-slice reading workflows in the terminal CLI:

- reading a **Point-in-time view** at an explicit **Query position**;
- comparing two dates with a between-dates **Diff** of two **Point-in-time views**.

It covers the CLI command contract and presentation behavior.
`apps/cli` owns commands, command flags, argument parsing, and composition, and invokes `DifflawClient`.
`packages/presentation` turns `DifflawClient` results into view models and terminal output blocks and owns layout, context sizing, collapse and expand, highlighting, grouping, ordering, styling, and wording.
Presentation owns no legal or comparison semantics.

The following are explicitly outside this specification and its promises:

- accessibility conformance, accessibility constraints, or production quality;
- a web or browser user interface, an HTTP server, or a full-screen terminal UI (TUI);
- side-by-side Diff layout;
- configurable context sizing;
- **Proposal** impact, **Proposal** evolution, successive change comparison, and **Change history** presentation;
- machine-readable export formats, dataset formats, or API surfaces;
- implementation code, repository scaffolding, or a runnable prototype;
- new ADRs, core semantic changes, or `GLOSSARY.md` changes.

## Presentation boundary and view-model inputs

`apps/cli` parses commands and flags, composes the client, and renders results through `packages/presentation`, as planned in [`implementation-plan.md`](implementation-plan.md).
`packages/presentation` turns `DifflawClient` results into plain terminal output blocks.
It may rearrange display blocks, size unchanged context, collapse or expand unchanged content, and choose wording.
It must not align **Provisions**, resolve **References**, apply temporal or effectivity rules, render or parse **Citations**, infer **Provision lineage**, or drop a finding from a **Diff** result.

The following are the conceptual presentation-facing view-model inputs and invariants.
They are not transport schemas or TypeScript types; `client-contract` owns concrete DTO shapes.

| Input | Required content | Presentation obligation |
| --- | --- | --- |
| Selection and scope | Selected **Legal instrument**, derived selection, or **Provision** subtree; adapter-rendered **Citations** where available | Show selection and scope; pass raw selection inputs through without resolving them; surface ambiguous or unresolved selections without guessing |
| **Query positions** | Explicit **Legal time** input for each endpoint, plus any adapter-supplied interpretation assumptions | Show each query position; in a **Diff**, keep base and result query positions distinct |
| Derived state | Whether the result is a **Point-in-time view**, **Derived materialization**, **Diff**, or a **Hypothetical reading** supplied by a later workflow, and where derivation applies | Mark derived state visibly and state that it is not authoritative law; never present derived output as authoritative text |
| Content and structure | Structured content blocks, adapter-rendered **Citations**, and headings in scope | Render content in document order while preserving block distinctions such as headings, paragraphs, quotes, tables, and notes |
| Provision statuses and conditions | In-force or non-ordinary states supplied by the reading service, including not yet commenced, ended, repealed, conditional, suspended, partial, conflicted, unknown, or not covered, plus unresolved **References** | Leave ordinary in-force Provisions unannotated; mark non-ordinary states and conditions inline where they apply; never derive a status from absence |
| **Diff** result | Complete comparison over scope: aligned identity pairs, unmatched Provisions on each side, unchanged content, text changes, label, renumbering, placement, movement, and **Provision lineage** findings, ambiguous or unresolved pairings, inferred hints, and the pinned **Comparison policy** | Preserve every finding and its distinct kind; never flatten structural or lineage findings into plain text differences; label inferred hints as hints; keep unmatched Provisions separate from aligned Provisions |
| **Coverage**, gaps, and uncertainty | Declared **Coverage**, its declared gaps, unresolved or ambiguous evidence, and conflicts | Show a compact warning whenever **Coverage** has gaps or the result is uncertain or conflicted; render incomplete or absent evidence as unknown or not covered, never as "no changes" |
| Provenance and pinned inputs | **Official sources**, capture provenance, assumptions, adapter and rule versions, **Comparison policy** identity and version, and pinned **Text versions** and **Legal changes** | Keep a compact summary visible by default — source count, assumption count or indicator, **Comparison policy** identity and version for a **Diff**, and presence of pinned inputs; expose full detail under `--provenance`; never imply that derived readings are official publications |

Presentation invariants:

- A **Diff** result is complete. Presentation may collapse or limit unchanged context, but it must preserve every finding, unmatched Provision, ambiguous pairing, conflict, and **Coverage**-gap warning.
- Derived status, uncertainty, conflict, and incomplete coverage are meaning-changing status. They are never suppressed by a display mode.
- Ordinary in-force content is unannotated. Non-ordinary status, conditions, and derivation are marked where they apply.
- Presentation uses adapter-rendered **Citations** as supplied. It does not parse numbering grammar or invent citation labels.
- Incomplete evidence is reported as unknown or not covered, never as "no changes" or repeal.
- Grouping and ordering follow the comparison and reading results; presentation does not recompute alignment, placement, or chronology.

## CLI model

The CLI is stateless and explicit.
Each command names its selection and temporal inputs, writes plain terminal output, and keeps no persistent session, workspace, saved selection, or hidden current date.
There is no full-screen TUI or separate navigation screen.

Conceptual command shapes:

```text
difflaw read <selection> --at <date> [--provision <reference>] [--provenance] [--minimal]
difflaw diff <selection> --from <date> --to <date> [--provision <reference>] [--all] [--provenance] [--minimal]
```

- `<selection>` identifies a **Legal instrument**, a **Provision** subtree, or a derived selection.
- `--provision <reference>` further narrows a selected **Legal instrument** or derived selection to a **Provision** subtree through the client and adapter boundary.
- `--at <date>` supplies the explicit **Query position** for `read`.
- `--from <date>` and `--to <date>` supply the base and result **Query positions** for `diff`.
- Selection resolution, citation parsing and rendering, and temporal interpretation belong to the client and adapter. Presentation passes inputs through and displays resolved assumptions and adapter-rendered labels from the result.
- An ambiguous or unresolved selection is shown as an error or unresolved result; presentation never picks a candidate silently.

Display flags:

| Flag | Commands | Behavior |
| --- | --- | --- |
| `--provision <reference>` | `read`, `diff` | Narrows the scope to a **Provision** subtree |
| `--provenance` | `read`, `diff` | Adds full provenance, assumptions, and pinned inputs alongside the default output |
| `--minimal` | `read`, `diff` | Opt-in terse mode that removes decorative framing and secondary prose while keeping identity and meaning-changing markers |
| `--all` | `diff` | Expands all collapsed unchanged **Provisions** and all unchanged text context |

There is no `--context` flag or other configurable context-sizing option in the first slice.
Context sizing is fixed by this specification.

## Notices and display modes

Every reading and every **Diff** begins with an always-visible compact summary header.
By default the header carries selection and scope, **Query positions**, derived-state markers (including a **Hypothetical reading** marker if supplied by a later workflow), **Coverage** status and warnings for **Coverage** gaps, uncertainty, conflicts, or ambiguity, and a compact provenance summary: source count, assumption count or indicator, presence of pinned inputs, and the **Comparison policy** identity and version for a **Diff**.
Affected **Provisions** and findings carry inline markers in the body.

`--provenance` adds full detail for **Official sources**, capture provenance, assumptions, pinned inputs, adapter and rule versions, and the **Comparison policy**.
It does not replace or hide the compact header warnings or inline markers.

`--minimal` is an opt-in terse mode.
It suppresses decorative framing, scope and provenance prose, unchanged context and its summaries, and secondary labels.
It retains:

- a one-line identity of selection and **Query positions**;
- the derived-state marker;
- every mandatory warning for **Coverage** gaps, uncertainty, conflict, or ambiguity;
- the **Provision** scope and finding kind of every **Diff finding**;
- every content item, status marker, and **Diff finding** that would otherwise appear.

Meaning-changing status is never hidden by a display mode, and findings are never dropped to shorten output.

The default header is a compact summary rather than a substitute for inline state.
For example, an incomplete reading shows both a header warning and the affected Provision or scope marker; a **Diff** shows a **Coverage**-gap warning and explicit unknown or not covered scope information.

## Reading presentation

`read` renders the selected scope in document order with adapter-rendered **Citations**, headings, and structured content blocks.
The selection may cover a whole **Legal instrument**, a **Provision** subtree, or a derived selection.
`--provision` narrows the displayed scope; there is no separate outline or navigation screen.

Reading output has three layers:

1. the compact summary header with selection and scope, **Query position**, derived-state marker, compact provenance summary, and any **Coverage**-gap, uncertainty, or conflict warnings;
2. content in document order;
3. inline markers only where a **Provision**, **Reference**, or scope has a non-ordinary status, condition, or derivation.

Ordinary in-force **Provisions** are unannotated.
Non-ordinary states and conditions are marked inline where they apply, including not yet commenced, ended, repealed, conditional, suspended, partial, conflicted, unknown, not covered, unresolved **Reference**, and **Derived materialization**.
A **Derived materialization** is marked both in the header and at the scope it covers.

Structured content blocks retain their visible distinctions through indentation and textual labels.
Presentation does not flatten headings, notes, or tables into undifferentiated prose.

## Between-dates Diff presentation

`diff` uses an inline sequential textual layout as its default and only first-slice layout.
Side-by-side layout is deferred.

The compact summary header shows the selection and scope, the base and result **Query positions**, the derived **Diff** marker, the compact provenance summary including **Comparison policy**, **Coverage** status, and any **Coverage**-gap, conflict, or ambiguity warnings.
Default output groups findings under their **Provision** scope in document order.

The presentation keeps every **Diff finding** kind distinct:

- **Text changes** inside aligned **Provisions** are rendered inline with explicit delete and insert markers.
  Deleted base text uses `-`; inserted result text uses `+`; unchanged context uses the space prefix.
  A replacement is shown as deleted base text followed by inserted result text.
- **Unchanged text context** inside a changed **Provision** shows a fixed three lines before and after a change.
  There is no configurable context size.
- **Contiguous unchanged Provision runs** between findings collapse to a summary line with the count and adapter-rendered labels when available.
  `--all` expands every unchanged **Provision** and all unchanged text context.
- **Structural observations** — label change or renumbering, movement or reordering, and placement changes — appear as distinct labelled findings at their **Provision** scope, using the finding kind supplied by the comparison result.
  They are not fused into text deltas, and presentation does not infer renumbering from the shape of citation labels.
- **Provision lineage** observations — split, merge, and successor — appear as distinct labelled findings showing continuing, retired, and new **Provisions** from the result.
  Presentation does not restyle a split or merge as ordinary insert and delete.
- **Unmatched inserted and removed Provisions** appear separately from aligned **Provisions**, with their own content.
- **Ambiguous or unresolved pairings** and **inferred hints** are explicitly marked as ambiguous, unresolved, or inferred.
  Inferred hints never read as identity or **Provision lineage**, and ambiguous pairings are never presented as ordinary text differences.
- **Unknown or not covered** evidence is shown explicitly.
  When coverage is incomplete, missing content is reported as unknown or not covered, never as "no changes", removal, or repeal.

## Worked examples

All examples below are synthetic fixture output, not real Brazilian legal text.
The instrument name and citations (for example `Synthetic Charter` and `S1`) are illustrative adapter-rendered labels.

### Reading: ordinary default output

```text
$ difflaw read "Synthetic Charter" --at 2025-06-01
Reading: Synthetic Charter
Query position: 2025-06-01
Derived: Point-in-time view — not authoritative law · Coverage: no gaps declared
Provenance: 1 Official source · 1 assumption · pinned inputs recorded

[S1] This Synthetic Charter is a fixture used only to illustrate reading output.

[S2] Every notice under this Charter must be written.
```

### Reading: derived materialization and incomplete coverage

```text
$ difflaw read "Synthetic Charter" --provision S3-S6 --at 2025-06-01
Reading: Synthetic Charter · Scope: S3–S6
Query position: 2025-06-01
Derived: Point-in-time view with Derived materialization — not authoritative law · Coverage: incomplete
Provenance: 1 Official source · 2 assumptions · pinned inputs recorded
Warning: Coverage is incomplete; absent evidence is unknown or not covered, not "no changes".

[S3] A synthetic provision assembled from available Text versions and Legal changes.
  [derived materialization]

[S4] A second synthetic provision with a provisional reading.
  [derived materialization]

[S5] [not yet commenced] A synthetic provision whose Commencement has not arrived.

[S6] [conditional] A synthetic provision whose Applicability is conditional.
```

### Reading: incomplete and uncertain result

```text
$ difflaw read "Synthetic Charter" --provision S7-S10 --at 2025-06-01
Reading: Synthetic Charter · Scope: S7–S10
Query position: 2025-06-01
Derived: Point-in-time view — not authoritative law · Coverage: incomplete
Provenance: 2 Official sources · 2 assumptions · pinned inputs recorded
Uncertainty: conflicting temporal assertions · unresolved Reference
Warning: Coverage is incomplete; absent evidence is unknown or not covered, not "no changes".

[S7] [conflicted] Synthetic text with conflicting temporal assertions.

[S8] [suspended] Synthetic text whose effect is suspended.

[S9] [partial] Synthetic text with an inline [unresolved Reference: "Synthetic raw citation text"]; partial Coverage for this Query position.

[S10] status: unknown (not covered by available evidence)
```

### Reading: `--minimal`

```text
$ difflaw read "Synthetic Charter" --at 2025-06-01 --minimal
Synthetic Charter · 2025-06-01 · Point-in-time view — not authoritative law · Coverage: incomplete
Warning: Coverage is incomplete; absent evidence is unknown or not covered, not "no changes".

[S1] This Synthetic Charter is a fixture used only to illustrate reading output.

[S2] Every notice under this Charter must be written.
```

### Between-dates Diff: default output

```text
$ difflaw diff "Synthetic Charter" --from 2024-01-01 --to 2025-06-01
Diff: Synthetic Charter
Base Query position: 2024-01-01 (Point-in-time view)
Result Query position: 2025-06-01 (Point-in-time view)
Derived: Diff — not authoritative law · Coverage: no gaps declared
Provenance: 2 Official sources · 2 assumptions · Comparison policy: synthetic-policy 1.0 · pinned inputs recorded

... 2 unchanged Provisions (S1–S2) ...

[S3]
  First unchanged context line.
  Second unchanged context line.
  Third unchanged context line.
- An old synthetic sentence.
+ A new synthetic sentence.
  Fourth unchanged context line.
  Fifth unchanged context line.
  Sixth unchanged context line.

[S4] -> [S5]
  [label change] Citation label changed S4 -> S5 (comparison finding kind: renumbering); text unchanged.

[S6]
  [movement] Moved from Part I to Part II; text unchanged.

[S7] -> [S7], [S8]
  [split] Continuing Provision S7; new Provision S8; lineage recorded.

[S9], [S10] -> [S9]
  [merge] Continuing Provision S9; retired Provision S10; lineage recorded.

[S11] -> [S12]
  [successor] Retired Provision S11; new Provision S12; successor lineage recorded.

[inserted Provision] [S13]
  [S13] Synthetic text for a Provision present only at the result Query position.

[removed Provision] [S14]
  [S14] Synthetic text for a Provision present only at the base Query position.

[ambiguous pairing]
  Base Provision [S15] and result Provisions [S16] and [S17] cannot be paired by identity or explicit lineage.
  Pairing unresolved; not presented as a text replacement.

[inferred hint]
  Base Provision [S18] and result Provision [S19] have similar text.
  Similarity is an inferred hint only; no identity or Provision lineage is asserted.

... 3 unchanged Provisions (S20–S22) ...
```

### Between-dates Diff: `--all`

`--all` expands collapsed unchanged **Provisions** and full unchanged text context within changed **Provisions**, while keeping every other layout rule unchanged.

```text
$ difflaw diff "Synthetic Charter" --from 2024-01-01 --to 2025-06-01 --all
Diff: Synthetic Charter
Base Query position: 2024-01-01 (Point-in-time view)
Result Query position: 2025-06-01 (Point-in-time view)
Derived: Diff — not authoritative law · Coverage: no gaps declared
Provenance: 2 Official sources · 2 assumptions · Comparison policy: synthetic-policy 1.0 · pinned inputs recorded

[S1] This Synthetic Charter is a fixture used only to illustrate reading output.

[S2] Every notice under this Charter must be written.

[S3]
  First unchanged context line.
  Second unchanged context line.
  Third unchanged context line.
- An old synthetic sentence.
+ A new synthetic sentence.
  Fourth unchanged context line.
  Fifth unchanged context line.
  Sixth unchanged context line.
  Seventh unchanged context line.
  Eighth unchanged context line.
  Ninth unchanged context line.
  Tenth unchanged context line.
```

### Between-dates Diff: incomplete coverage

```text
$ difflaw diff "Synthetic Charter" --from 2024-01-01 --to 2025-06-01
Diff: Synthetic Charter
Base Query position: 2024-01-01 (Point-in-time view)
Result Query position: 2025-06-01 (Point-in-time view with Derived materialization)
Derived: Diff — not authoritative law · Coverage: incomplete
Provenance: 2 Official sources · 2 assumptions · Comparison policy: synthetic-policy 1.0 · pinned inputs recorded
Warning: Coverage is incomplete; absent evidence is unknown or not covered, not "no changes".

[S3]
  [text change]
- An old synthetic sentence.
+ A new synthetic sentence.

[ambiguous pairing] Base Provision [S15] and result Provision [S16] cannot be paired by identity or explicit lineage.

[not covered] Provisions S17–S19 are not covered by available evidence; change status is unknown.
```

### Between-dates Diff: `--minimal`

```text
$ difflaw diff "Synthetic Charter" --from 2024-01-01 --to 2025-06-01 --minimal
Synthetic Charter · 2024-01-01 -> 2025-06-01 · Diff — not authoritative law · Coverage: incomplete
Warning: Coverage is incomplete; absent evidence is unknown or not covered, not "no changes".
[S3]
- An old synthetic sentence.
+ A new synthetic sentence.
[ambiguous pairing] S15 -> S16
[not covered] S17–S19
```

### `--provenance`

`--provenance` adds a detail section after the default output.
The section lists sources, assumptions, and pinned inputs while keeping the compact header and all inline markers.

```text
$ difflaw read "Synthetic Charter" --provision S2 --at 2025-06-01 --provenance
Reading: Synthetic Charter · Scope: S2
Query position: 2025-06-01
Derived: Point-in-time view — not authoritative law · Coverage: no gaps declared
Provenance: 1 Official source · 1 assumption · pinned inputs recorded

[S2] Every notice under this Charter must be written.

Provenance and assumptions
  Assumptions
    - Date-only Query position 2025-06-01 interpreted by synthetic adapter rule boundary:start-of-day.
  Sources
    - Official source: Synthetic Official Gazette, synthetic publication reference 2024-001.
    - Capture: synthetic capture identifier, synthetic retrieval metadata, synthetic checksum.
  Pinned inputs
    - Adapter and rules: synthetic-adapter 0.1.0.
    - Text versions: synthetic text-version identifiers used by this reading.
    - Legal changes: synthetic legal-change identifiers considered by this reading.
```

For a **Diff**, `--provenance` covers both endpoints and the comparison.

```text
$ difflaw diff "Synthetic Charter" --from 2024-01-01 --to 2025-06-01 --provenance
Diff: Synthetic Charter
Base Query position: 2024-01-01 (Point-in-time view)
Result Query position: 2025-06-01 (Point-in-time view)
Derived: Diff — not authoritative law · Coverage: no gaps declared
Provenance: 2 Official sources · 2 assumptions · Comparison policy: synthetic-policy 1.0 · pinned inputs recorded

[S3]
  First unchanged context line.
  Second unchanged context line.
  Third unchanged context line.
- An old synthetic sentence.
+ A new synthetic sentence.
  Fourth unchanged context line.
  Fifth unchanged context line.
  Sixth unchanged context line.

Provenance and assumptions
  Base endpoint
    Assumptions
      - Date-only Query position 2024-01-01 interpreted by synthetic adapter rule boundary:start-of-day.
    Sources
      - Official source: Synthetic Official Gazette, synthetic publication reference 2023-014.
      - Capture: synthetic base capture identifier, synthetic retrieval metadata, synthetic checksum.
    Pinned inputs
      - Adapter and rules: synthetic-adapter 0.1.0.
      - Text versions: synthetic base text-version identifiers.
      - Legal changes: synthetic legal-change identifiers considered at the base Query position.
  Result endpoint
    Assumptions
      - Date-only Query position 2025-06-01 interpreted by synthetic adapter rule boundary:start-of-day.
    Sources
      - Official source: Synthetic Official Gazette, synthetic publication reference 2024-001.
      - Capture: synthetic result capture identifier, synthetic retrieval metadata, synthetic checksum.
    Pinned inputs
      - Adapter and rules: synthetic-adapter 0.1.0.
      - Text versions: synthetic result text-version identifiers.
      - Legal changes: synthetic legal-change identifiers considered at the result Query position.
  Comparison
    Pinned Comparison policy: synthetic-policy 1.0 (presentation-insignificant normalisation and permitted inferred alignment hints).
    Complete Diff result retained by presentation; unchanged context may be collapsed.
```

For a **Diff**, the provenance section records both **Query positions**, each endpoint's pinned inputs, the **Comparison policy** identity and version, and any **Derived materialization** provenance.
