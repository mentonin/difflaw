## Agent skills

### Issue tracker

Issues live in GitHub Issues at `mentonin/difflaw`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context. See `docs/agents/domain.md`.

### Git workflow

Merge with fast-forward when possible.
Use `git merge --ff-only` to integrate a branch that is a descendant of the current branch, and only create a merge commit when fast-forward is not possible or explicitly needed.
