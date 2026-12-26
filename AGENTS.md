# Agent workflow

How work happens in this repository, for any person or coding agent. Claude Code imports this file from `CLAUDE.md`.
The setup is [claude-code-harness](https://github.com/NemesLaszlo/claude-code-harness), cut down to what a small web app
needs. Contributors do not have to use it; `CONTRIBUTING.md` is enough for a pull request.

## The loop

| Step | Skill | What happens |
|---|---|---|
| Start | `start-work` | Reads the repo's state and sizes the change. Small: build it. Otherwise `plan-feature` drafts `_Plans/<topic>-YYYY-MM/PLAN.md`, `review-plan` reviews it, the owner approves. No code before that. |
| Build | `implement`, or directly for a small change | One builder agent per task, each with its test. |
| Review | `review-code` | Scope resolved with git, depth by size and risk, every finding refuted with quoted evidence, fixes re-reviewed until clean. |
| Finish | `finish-work` | Docs moved, checks with their numbers, a report with proposed commit messages. |

Also: `investigate` (root cause before fixing a bug you do not understand), `security-scan` (before a larger change lands),
`unslop` (every text a person will read).

A change is **small** when it touches a few files and none of the file format, stored data, the merge or the
workflows. Anything else gets a plan.

## How a change lands

- Nothing is committed or pushed unless the owner asks. Never stash, reset, clean or check out over uncommitted work.
- Contributors open a pull request against `main`; the checks in `ci.yml` and `codeql.yml` must pass.
  A push to `main` publishes the site.
- A commit holds one coherent change with its tests and docs, staged by name. The subject says what changed, in the
  imperative; the body says why. No plan or finding ids, no AI co-author trailers or "Generated with" lines.
- Never force-push `main`.

## Plans and evidence

Plans (`_Plans/`) and review packs (`.local/`) are git-ignored: they stay on the machine. A claim that something works
points at its proof: a test that fails without the change, a screenshot, or a measured number. Say
plainly what was not verified, above all which browsers a change was not run in.

## Models

Agents that plan, investigate or review correctness run on **fable**; agents that build, and the design side of
reviews, run on **opus**. A review's serious findings are refuted by the model that did not find them. When fable is
not available, name opus for the run and record that the second opinion was lost.

## Working together

- Uncommitted changes that are not yours belong to someone: never overwrite, stage or revert them; ask.
- One end-to-end run at a time: they share `dist/` and port 4173. Review agents read, never build.

## Never

- Write code for a plan-size change before the plan is approved, or call work done before `review-code` is clean.
- Read or print secrets. Never put real names or data of a real board in code, a test, a screenshot or a commit.
- Weaken a test, a lint rule or a review step to make a change pass.
- Change an invariant below without the owner's decision recorded.

## This repository

### Layout

| Path | What |
|---|---|
| `src/domain/` | The board as data and everything that can happen to it: operations, merge, filter, flow, templates, CSV. No React, no storage |
| `src/storage/` | IndexedDB, the open board with undo (`session.ts`), files, settings of this browser |
| `src/pages/` | The three pages: boards, board, flow |
| `src/ui/`, `src/lib/` | Shared controls, dialogs, popovers; router, hooks, formats, updates |
| `src/service-worker.js` | Offline use. The build fills in the version and the files (`vite.config.ts`) |
| `tests/unit/`, `tests/e2e/` | Vitest; Playwright against the production build |
| `scripts/` | Screenshots and the export of the diagrams |
| `docs/` | Guides linked from `README.md`, the diagrams (`.drawio` with its `.png`) and the screenshots |

`docs/architecture.md` has a table that says where to start for a change.

### Code and comments

- TypeScript without semicolons, single quotes, two spaces, lines up to about 120 characters, longer only for a row of
  classes or props. Look at the files next to yours and write the same way.
- A file says at its top, or at the one thing it exports, what it is for. Someone who opens it for the first time should
  know after that whether they are in the right place.
- An exported function gets a comment when its name does not say everything: what null means, what is left out, what it
  does when something is missing. A name that says it all, such as `deleteTask`, needs none.
- Inside the code, a comment says why, and names the case that would break without the line. It never repeats the code.
- A comment is part of the change: one that is no longer true is a bug.

### Commands and checks

```bash
npm run lint
npm test                                      # unit tests, about a second
npm run build                                 # type check and build
npm run test:e2e                              # Chromium, Firefox, WebKit and two phones, on the production build
npm run screenshots                           # writes docs/screenshots/ again; look at them before you commit
bash scripts/diagrams.sh                      # .drawio to .png, needs Docker
```

### Environment and tests

- Node.js 26 (`.nvmrc`). `npm run dev` serves http://localhost:5173.
- The content security policy and the service worker exist only in the build. What depends on them is tried with
  `npm run build && npm run preview` or the end-to-end tests, never with `npm run dev`.
- `npx playwright install` once, for the browsers. A part of the tests: `npm run test:e2e -- --project=chromium -g "filter"`.
- The end-to-end tests build the app and serve it on port 4173. If something already answers there, they test that and do
  not build (except in CI): stop an old preview first.
- The unit tests need no browser: IndexedDB is `fake-indexeddb`, and in `src/domain/` the time is a parameter.
- What no test here shows: a real phone, a real screen reader, Safari itself (WebKit is close, not the same), and an update
  of the published site.

### Hard invariants and one-way doors

- A file that was exported once can be imported for good. A new format gets a new `version`, and `parseFile` reads all of
  them. The same holds for boards in IndexedDB.
- Every changed field gets its time through `patch()`. `mergeBoards` stays commutative and idempotent, and copies that went
  around are equal; the test with random work proves it.
- Nothing leaves the browser: no server, no analytics, no fonts or scripts from elsewhere. The content security policy in
  `vite.config.ts` enforces it.
- An imported file is untrusted. It passes the schema in `file.ts` before anything uses it.
- An import never overwrites without showing what it will do, and a failed save is never silent.
- No control has the look of the browser: use those in `src/ui/`, and `data-tip` in place of `title`. No `<select>`, no date
  or number field, no `required`.
- Everything works with the keyboard, on a phone 360 pixels wide, and in light and dark.
- The names `kanban-board` (database, channel, start of the cache name) and `kanban-board.settings` (localStorage) stay: they are where the data is.
- Runtime dependencies stay few: React, drag and drop, idb, zod and icons. Another one needs a reason in the pull request.

### Versions

There are no releases. `main` is what is published. A change that users notice gets a line in `CHANGELOG.md` under its date.
