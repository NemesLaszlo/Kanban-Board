# Kanban-Board

@AGENTS.md

`AGENTS.md` (imported above) owns the loop, the landing rules and everything about this repo. `REVIEW.md` holds the
review questions. This file holds only what Claude Code needs on top of them.

A Kanban board that runs entirely in the browser: React 19, TypeScript, Vite and Tailwind CSS, with the boards in
IndexedDB, published as static files on GitHub Pages. People share a board by exporting it as a file, and the app merges
the copies field by field. It has no server, no accounts and no live sync, on purpose.

## Where to work

A file without a folder is in the folder of the one before it, a test class in the test project.

| If the task touches... | Work in | Read first | Proven by |
|---|---|---|---|
| What a task or board has, and what can happen to it | `src/domain/model.ts`, `operations.ts` | `docs/data.md` | `tests/unit/operations.test.ts` |
| Merging copies, undo | `src/domain/merge.ts`, `entity.ts` | `docs/data.md`, How two copies are merged | `tests/unit/merge.test.ts` |
| Saving, several tabs, import, export | `src/storage/`, `src/domain/csv.ts`, `src/pages/boards/ImportDialog.tsx` | `docs/architecture.md`, What happens when you change something | `tests/unit/storage.test.ts`, `tests/e2e/sharing.spec.ts` |
| A page or a dialog | `src/pages/`; the frame of every dialog is `src/ui/Dialog.tsx` | `docs/architecture.md`, Where to change what | `tests/e2e/board.spec.ts`, `editing.spec.ts` |
| A button, field, list or popover | `src/ui/` | its neighbors in `src/ui/` | `tests/e2e/controls.spec.ts`, `accessibility.spec.ts`, `phone.spec.ts` |
| Search and filters, settings | `src/domain/filter.ts`, `src/storage/settings.ts` | their comments | `tests/unit/filter.test.ts`, `settings.test.ts` |
| The numbers and charts of the flow page | `src/domain/flow.ts`, `src/pages/flow/` | the comments in `flow.ts` | `tests/unit/flow.test.ts` for the numbers, `tests/e2e/board.spec.ts` for the page |
| Offline use, new versions, the content security policy | `src/service-worker.js`, `src/lib/updates.ts`, `vite.config.ts` | `docs/architecture.md`, Offline use and Security | `tests/e2e/update.spec.ts` (versions), `sharing.spec.ts` (offline); no test is about the policy |
| Checks and publishing | `.github/workflows/` | `docs/publishing.md` | the checks of the pull request; publishing itself runs only on `main` |

## Rules

- Run the loop without being asked: `start-work` before the first edit of a code change, `review-code` after the
  last one, `finish-work` before saying anything is done. Say in one line which step you are on.
- Query Context7 (`.mcp.json`) before coding against a library, SDK, CLI tool or GitHub action.
- Look at every change of the interface in a browser before you say it works: light and dark, 360 pixels wide, and with
  the keyboard alone.
- Models: agents that plan, investigate or review correctness run on **fable**; agents that build, and the design side
  of reviews, run on **opus**. Never downgrade an agent without asking.
- Builders do the building: a task or a fix goes to its builder agent, unless it is a one-line change.
- Ask questions as a choice of options with a recommendation first, one decision at a time.
- Apply `/unslop` to every commit message, report, plan, doc edit and comment.

## Agents

Each agent ends with project notes: what matters in this repo for its job.

| Agent | Role | Model |
|---|---|---|
| Feature Planner (`feature-planner`) | Plans against the file format, the merge and boards that exist, read-only | fable |
| DeepDive (`deepdive`) | Root causes in saving, merging, tabs and the service worker, read-only | fable |
| Security Vulnerability Scanner (`security-vulnerability-scanner`) | Imported files, what reaches HTML, the content security policy, read-only | fable |
| Clean Code Architect (`clean-code-architect`) | The only builder: React and TypeScript, service worker, tests, docs, workflows | opus |

## Which skill runs which agent

| Step | Skill | Agents |
|---|---|---|
| Start | `start-work` | `plan-feature` (Feature Planner) drafts, `review-plan` (fresh reviewers) reviews |
| Build | `implement` | Clean Code Architect |
| Review | `review-code` | fresh reviewers; fixes by the Clean Code Architect |
| Finish | `finish-work` | main context |
| Any | `investigate` | DeepDive |
| Before a larger change lands | `security-scan` | Security Vulnerability Scanner |

## Hand-offs between agents

- Bug: DeepDive (`investigate`) → Clean Code Architect, with the handoff as its brief, or `plan-feature` when the fix
  has several tasks → `review-code`.
- Security: Security Scanner (`security-scan`) → the owner's yes for a sensitive area (`REVIEW.md`) →
  Clean Code Architect → `review-code`.
- A new or changed field: one task for the data (the planner's notes list its parts), with a test with an old board, and only
  then the tasks for the interface.
