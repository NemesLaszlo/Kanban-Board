# Contributing

Bug reports and pull requests are welcome. For anything larger than a small fix, open an issue first, so that we agree on
the change before you spend time on it.

## Building and testing

You need Node.js 22.13 or newer.

```bash
npm ci
npm run dev                       # http://localhost:5173
npm run lint
npm test                          # unit tests
npx playwright install            # once: the browsers for the next line
npm run test:e2e                  # builds the app and tests it in all browsers
```

To run a part of the browser tests: `npm run test:e2e -- --project=chromium -g "filter"`. If something already listens on
port 4173, the tests use that instead of building again.

[Architecture](docs/architecture.md) explains where things are.

## Pictures and diagrams

```bash
npm run screenshots               # takes all pictures in docs/screenshots/ again
bash scripts/diagrams.sh          # exports docs/diagrams/*.drawio as .png, needs Docker
```

The diagrams can be edited at [draw.io](https://app.diagrams.net/) or in its desktop app. Commit the `.drawio` file and the
`.png` together.

## Pull requests

- Add a test that fails without your change.
- Check it with the keyboard, on a narrow window, and in light and dark.
- Boards and files that exist must still open. `AGENTS.md` lists what must not change. It also describes the Claude Code
  setup the maintainer works with; you do not need it.
- Update the docs, take the pictures again if the look has changed, and add a line to `CHANGELOG.md` when users will notice
  the change.
- Your contribution is published under the [MIT license](LICENSE).
