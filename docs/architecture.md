# Architecture

The app is a set of static files. All of the work happens in the browser.

![The parts of the app](diagrams/architecture.png)

([Source of the diagram](diagrams/architecture.drawio). It opens in [draw.io](https://app.diagrams.net/).)

## The parts

| Folder | What is in it | What it may use |
|---|---|---|
| `src/domain/` | The board as data, and everything that can happen to it: operations, merge, filter, flow, CSV | Nothing else. No React, no storage, and the time is a parameter |
| `src/storage/` | The database, the open board, files, settings | `domain` |
| `src/ui/`, `src/lib/` | Buttons, fields, dialogs, popovers; router, hooks, formats, updates | `domain`, and React |
| `src/pages/` | The three pages: boards, board, flow | All of the above |

The rules of the board are plain functions that take a board and return a new one. This is why they can be tested without a
browser, and why undo, saving and merging can all be built on the same idea: compare two boards.

## Where to change what

Each file says at its top, or at the one thing it exports, what it is for.

| To change | Start in |
|---|---|
| What a task, a column or a person has | `src/domain/model.ts`, then the schema in `src/storage/file.ts` and the table in [data.md](data.md). Old boards and files must still open |
| What can happen to a board | `src/domain/operations.ts` |
| How two copies become one, and undo | `src/domain/merge.ts` |
| How boards are stored, and what tabs tell each other | `src/storage/database.ts`, `src/storage/session.ts` |
| The page of a board | `src/pages/board/BoardPage.tsx` puts the parts together; `context.ts` is what they all can use |
| A dialog of the board menu | `src/pages/board/BoardDialogs.tsx` lists them |
| An open task | `src/pages/board/TaskDialog.tsx` |
| The search and the filters | `src/domain/filter.ts`, `src/pages/board/BoardHeader.tsx` |
| The first page, import and backup | `src/pages/boards/BoardsPage.tsx`, `useBoardActions.ts` |
| The numbers and charts of the flow page | `src/domain/flow.ts`, `src/pages/flow/` |
| Colors, light and dark | `src/index.css` |
| Offline use and new versions | `src/service-worker.js`, `src/lib/updates.ts` |

## What happens when you change something

A component calls `apply()` with one of the functions from `src/domain/operations.ts`. The open board (`BoardSession` in
`src/storage/session.ts`) shows the result at once, remembers the step for undo, and saves.

![How a change is saved](diagrams/saving.png)

([Source of the diagram](diagrams/saving.drawio))

- **Two tabs** can have the same board open. A save reads what is stored, merges it and writes it back in one transaction,
  so no tab overwrites the other. The other tabs hear about it through a `BroadcastChannel`.
- **Changes during a save** go out together in the next one.
- **A save that fails** leaves the board as it is on the screen and shows a warning with *Try again*.
- **A text field** saves when it is left, also when its dialog closes or the back button takes it away. The text of a form
  with a button, such as a new comment, is kept in `sessionStorage` until it is sent (`src/lib/drafts.ts`).
- **Undo** does not go back to an old copy of the board. It takes back what one step changed, and leaves alone what came in
  from another tab since then.

## Addresses

The address after the `#` says what is open, because a static host only knows real files:

| Address | Page |
|---|---|
| `#/` | The boards |
| `#/board/<id>` | A board |
| `#/board/<id>/task/<id>` | A board with a task open |
| `#/board/<id>/flow` | The flow page |

## Offline use

The build writes `sw.js`, a service worker with the list of all files and a version made from their content. It keeps the
files in a cache and answers from there, so a page never mixes files of two versions.

`src/lib/updates.ts` brings people a new version. The browser loads it in the background: when a page opens, when someone
comes back to an open tab, and once an hour. What happens then depends on the page:

- **A page that opens** starts a new version that is already loaded. Nobody has begun to work there yet.
- **A page that is open** shows *A new version is ready* and waits for a click on *Reload*. The message is also in open
  dialogs. The field with the focus is saved first, and there is no reload when a save has failed. Only the tab with the
  click reloads. The others offer it too, because someone may be in the middle of a sentence there.

## Security

- **Nothing from elsewhere.** A content security policy in the page allows scripts and connections only from the site
  itself. There are no fonts, trackers or scripts from other servers.
- **Imported files are not trusted.** Every field is checked against a schema (`src/storage/file.ts`). Unknown fields are
  dropped, ids have to be UUIDs, texts have a size limit, and times from the far future are refused.
- **Text stays text.** React escapes it, and only addresses with `http` or `https` become links.
- **CSV.** A cell that starts like a formula gets an apostrophe in front, or a spreadsheet would run it.

What this does not cover is in [SECURITY.md](../SECURITY.md).

## Tests

| Tests | What they check |
|---|---|
| `tests/unit/` | The rules, the database and the file format. One test lets several people do random work on copies, exchange them in random order, and checks that all end up with the same board |
| `tests/e2e/` | The production build in Chromium, Firefox and WebKit, and on two phones: dragging with the mouse and the keyboard, two people who merge, two tabs, no network, a new version, and accessibility with [axe](https://github.com/dequelabs/axe-core) in light and dark |

## Decisions

**No server.** The app can be hosted for free, there is nothing to run or to break into, and boards stay with the people
they belong to. The price is that nobody sees the changes of others at once.

**Merging instead of "last file wins".** Without a server, files are the only way to work together, and overwriting a
colleague's work would make that useless. A time for each field is enough for a merge that needs no questions. Libraries
for this (CRDTs such as Yjs) can also merge inside a text, but they store the board in a form that nothing else can read.
Here the file is plain JSON.

**IndexedDB instead of localStorage.** It has room for more than 5 MB, and its transactions make it safe to have two tabs
open.

**Few packages.** At runtime there are React, [@hello-pangea/dnd](https://github.com/hello-pangea/dnd) for dragging that
also works with the keyboard and a screen reader, [idb](https://github.com/jakearchibald/idb) for the database,
[zod](https://zod.dev/) for checking files, and [Lucide](https://lucide.dev/) for icons. Dialogs and
popovers use what the browser has for them, because it keeps them above the page and closes them with Escape. Lists, the calendar and the
other controls are drawn by the app (`src/ui/`), so they look the same everywhere, and so are the charts, as SVG.
