# Data and merging

## What is stored where

| Where | What | Exported? |
|---|---|---|
| IndexedDB, database `kanban-board`, store `boards` | One entry for each board, with everything in it | Yes |
| localStorage, key `kanban-board.settings` | Colours, who you are on each board, the time of the last backup | No |
| sessionStorage, keys `kanban-board.draft.*` | Texts that were typed but not sent, until the tab is closed | No |
| Cache storage, `kanban-board:<folder>:<version>` | The files of the app, for offline use | No |

A browser separates storage by domain, not by folder. All sites under the same `github.io` domain, and all apps under the
same domain of a company, can technically read and change each other's storage.

## The model

![The parts of a board](diagrams/data-model.png)

([Source of the diagram](diagrams/data-model.drawio). The types are in [`src/domain/model.ts`](../src/domain/model.ts).)

Everything in a board has:

| Field | Meaning |
|---|---|
| `id` | A random UUID |
| `createdAt` | When it was made, in milliseconds since 1970 |
| `changed` | For each field that was changed since, when that was |

`order` is a number, and a card that is dropped between two others gets one in between, so moving a card usually
changes only that card. `deleted` on the board holds the id and time of what was deleted. What belongs to a deleted task
goes with it and is not listed. A move is written each time someone brings a task into a column. The history of a task and the flow page are made from the moves.

## The file

An export is JSON. This is a board with one column and one task:

```json
{
  "format": "kanban-board",
  "version": 1,
  "exportedAt": "2026-12-14T09:00:00.000Z",
  "boards": [
    {
      "id": "0b9f3c1e-7a55-4e0e-9d0e-3f6a3f0f7c11",
      "info": {
        "id": "5d2c8f0a-64a1-4a8e-8a43-0c5b8a1f2e22",
        "createdAt": 1797238800000,
        "changed": {},
        "name": "Garden",
        "description": ""
      },
      "columns": {
        "a3a1c9d4-1f3b-4c7e-b0a9-7d1e2f3a4b33": {
          "id": "a3a1c9d4-1f3b-4c7e-b0a9-7d1e2f3a4b33",
          "createdAt": 1797238800000,
          "changed": {},
          "name": "To do",
          "stage": "waiting",
          "limit": null,
          "order": 1
        }
      },
      "tasks": {
        "c4b2d0e5-2a4c-4d8f-91ba-8e2f3a4b5c44": {
          "id": "c4b2d0e5-2a4c-4d8f-91ba-8e2f3a4b5c44",
          "createdAt": 1797238800000,
          "changed": { "title": 1797239100000 },
          "title": "Plant ten tomatoes",
          "description": "",
          "columnId": "a3a1c9d4-1f3b-4c7e-b0a9-7d1e2f3a4b33",
          "order": 1,
          "priority": "normal",
          "due": "2027-05-01",
          "assigneeIds": [],
          "labelIds": [],
          "archivedAt": null
        }
      },
      "people": {},
      "labels": {},
      "checklist": {},
      "comments": {},
      "moves": {},
      "deleted": {}
    }
  ]
}
```

You can write such a file with a script to bring tasks from another tool. The app checks it when you import it and names the
first thing that is wrong. A file of the same `id` merges with the board you have; use a new `id` for a new board.

The example has no `moves`, so the history of the task is empty. The flow page knows from the moves when work on a task
started. For a task that is already in progress or done, add a move with `taskId`, `columnId`, `personId` (or `null`) and the
time as `createdAt`.

`version` goes up when the format changes. Every version of the app reads the files of older versions, and refuses those of
newer ones instead of losing what it does not know.

## How two copies are merged

![Two people change a board and merge it](diagrams/merge.png)

([Source of the diagram](diagrams/merge.drawio). The code is in [`src/domain/merge.ts`](../src/domain/merge.ts).)

1. **Each field on its own.** For each field, the copy with the later time wins.
2. **The same time.** If two changes have the same millisecond, a fixed rule picks one, the same on both sides.
3. **Deleted things stay deleted,** unless the other side changed them after that. Then they come back, with everything that belongs to them.
4. **Nothing hangs in the air.** If one person deletes a column while another adds a task to it, the task goes to the first
   column. If a task is deleted, its comments and checklist go with it.

It follows that:

- the order does not matter: merging A into B gives the same as B into A;
- merging the same file again changes nothing;
- once everyone has merged everyone's copy, all of them have the same board.

An imported file can only change the board that has its `id`, and only after you confirm.

## Limits

- **Clocks.** The later change is found by the clocks of the computers. If one is wrong, its changes win or lose when they
  should not. On one computer, a change of a field is always later than the one before it, even if the clock was set back. A file with
  times more than ten years ahead is refused.
- **Texts are not mixed.** If two people edit the same description, the later one wins as a whole. The same goes for the
  people and the labels of one task.
- **`deleted` only grows.** It holds an id and a time for each deleted thing, about 60 bytes. Without it, an old copy would
  bring deleted tasks back.
- **Size.** A board with 1000 tasks opens in well under a second on a normal computer.
