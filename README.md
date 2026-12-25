# Kanban board

A Kanban board that runs entirely in the browser. There is no server, no account and nothing to install, and your boards
never leave your computer unless you export them. It is still made for more than one person: export a board as a file, and
when a colleague sends their copy back, the app merges both instead of overwriting one.

**[Open the app](https://nemeslaszlo.github.io/Kanban-Board/)** and choose *Open an example* to look around.

![A board with five columns](docs/screenshots/board.png)

## What it does

- **Boards** with your own columns, limits for work in progress, people, labels, priorities and due dates.
- **Tasks** with a description, a checklist, comments with answers, and a history of their moves.
- **Sharing by file.** Two people can change copies of the same board at the same time. Importing merges them, field by
  field, and shows what will change first.
- **A flow page** that uses the history of the board to show how long tasks take, how many get finished each week, and
  which ones are stuck.
- **Search and filters**, undo and redo, an archive, and an export for spreadsheets.
- **Works offline** after the first visit, with the mouse, the keyboard or a finger, in light and dark.

| | |
|---|---|
| ![A task with checklist and comments](docs/screenshots/task.png) | ![The flow page with charts](docs/screenshots/flow.png) |
| A task, with everything about it in one place | The flow page: how long work takes, and what is stuck |
| ![The question before an import](docs/screenshots/merge.png) | ![The board in dark colours](docs/screenshots/board-dark.png) |
| Importing the copy of a colleague | The same board in dark colours |

## Is it right for you?

It fits one person, or a small team that exchanges files now and then. It does not fit a team that needs to see each
other's changes at once: that needs a server, which this app leaves out on purpose. There is also no protection inside a
board: whoever has the file can read and change all of it.

The boards are in the storage of one browser. If that is cleared, they are gone, so use *Back up all boards* from time to
time. The app reminds you when the last backup is older than two weeks.

## Documentation

| Document | What is in it |
|---|---|
| [User guide](docs/user-guide.md) | Every part of the app, with pictures |
| [Architecture](docs/architecture.md) | How the code is built, and why it is built that way |
| [Data and merging](docs/data.md) | What is stored, the file format, and the rules of the merge |
| [Publishing](docs/publishing.md) | GitHub Pages, your own copy, your own server |
| [Contributing](CONTRIBUTING.md) | Building, testing, pull requests |
| [Changelog](CHANGELOG.md) | What has changed |

## Run it yourself

You need [Node.js](https://nodejs.org/) 22.12 or newer.

```bash
git clone https://github.com/NemesLaszlo/Kanban-Board.git
cd Kanban-Board
npm ci
npm run dev
```

It is written in TypeScript with React, Vite and Tailwind CSS.

## License

[MIT](LICENSE)
