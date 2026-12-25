# Review

What every review of a change checks, whoever does it. Each point is a yes-or-no question. A "no" blocks the change,
unless the owner accepts it with the reason recorded.

## Always

1. **Checks.** Do lint, the unit tests, the build and the end-to-end tests pass, with the counts recorded? In every browser,
   when the change is one that users touch?
2. **The plan.** Does the change do what its plan or issue says, all of it and only that?
3. **Invariants.** Does it leave the hard invariants in `AGENTS.md` alone, or name the owner's decision?
4. **Tests.** Is new behaviour covered by a test that fails without it, and a bug fix by one that reproduced the bug?
5. **Privacy.** Does everything stay in the browser? No request to another server, no real data in tests or screenshots?
6. **Docs.** Did the comments, `README.md`, `docs/`, the screenshots and `CHANGELOG.md` move with it?
7. **Dependencies.** Is each new or bumped package needed, free of known advisories, and under a licence that fits MIT?
8. **Evidence.** Does every claim in the report point at a test, a capture or a measured number?

## Sensitive areas

On top of those in `.claude/skills/review-code/lenses.md`:

- **Stored data:** `src/storage/`, `src/domain/merge.ts`, `src/domain/entity.ts`. Lost data is worse than a missing feature.
- **Untrusted input:** `parseFile` in `src/storage/file.ts`, `src/domain/csv.ts`, `src/ui/LinkedText.tsx`.
- **What the browser may do:** the policy in `vite.config.ts`, `src/service-worker.js`.
- **Publishing:** `.github/workflows/`, `LICENSE`.

A finding here is never fixed without the owner's yes, and a blocker here is never waived.

## Project lenses

`(correctness)` runs on fable, `(design)` on opus.

### two-copies (correctness)

Applies when: `src/domain/` or `src/storage/` is in the scope. Applies to plans: yes.

Two people have the same board, both change it, and they exchange files in any order. Does everyone end up with the same
board? Does a deletion stay, and a later change win? What if a clock is wrong, or the other file is from an older version?
And the same with two tabs, at the same moment?

### every-hand (correctness)

Applies when: something that users see is in the scope. Applies to plans: yes.

Does it work with the keyboard alone, with a screen reader, with a finger on a phone, in dark mode, and with long names or
many cards? Where does the focus go when a dialog closes or a card disappears?
