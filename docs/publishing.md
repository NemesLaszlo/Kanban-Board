# Publishing

The result of the build is a folder with static files. Any web server can host it.

## GitHub Pages

![From a pull request to the browser](diagrams/publishing.png)

([Source of the diagram](diagrams/publishing.drawio))

[`ci.yml`](../.github/workflows/ci.yml) checks every pull request. After a merge into `main` it runs the same checks again
and publishes the build that passed them. If one fails, the old version stays online.

This has to be switched on once: on GitHub, open **Settings**, then **Pages**, and set **Source** to **GitHub Actions**.
Until then, the *Publish to GitHub Pages* job fails.

Two more settings are worth it: **Private vulnerability reporting** (under **Advanced Security**), which the link in
[SECURITY.md](../SECURITY.md) needs, and a **ruleset** for `main` that requires the checks and forbids force pushes.

To go back to an older version, revert the commit on `main`. Boards are not affected by a new version or by going back, as
long as the data format is the same.

## Your own copy

1. Fork the repository.
2. Open the **Actions** tab of the fork and allow the workflows.
3. Switch on Pages as above.
4. Start the *CI* workflow on `main`, or push a commit.

Your copy is then at `https://<your name>.github.io/Kanban-Board/`. The build uses relative addresses, so another name for
the repository, or your own domain, needs no change. The links to the guide and the source code on the first page are in
`src/pages/boards/BoardsPage.tsx`.

The address is part of where a browser keeps the boards. If you move the app to another domain, everyone has to export their
boards at the old address and import them at the new one.

## Another web server

```bash
npm ci
npm run build
```

Copy the contents of `dist/` to the server, into any folder. Two copies in different
folders of one domain work, but they show the same boards. Two things matter:

- **HTTPS.** Browsers allow offline use, and some of what the app needs to create ids, only on `https://` addresses and on
  `localhost`.
- **No long caching of `index.html` and `sw.js`.** Send `Cache-Control: no-cache` for these two. The files in `assets/` have
  a hash in their name and can be kept for a year.

There is nothing to configure and there are no secrets. If the app is meant for some people only, protect the address on the
server. That protects the app, not the boards: those are in the browser of each person.

## Try the build on your computer

```bash
npm run build
npm run preview
```
