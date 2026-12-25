# Security

Please report a vulnerability privately, through
[Report a vulnerability](https://github.com/NemesLaszlo/Kanban-Board/security/advisories/new) on the Security tab, not in
a public issue. Do not attach a real board.

Fixes go into `main`, which is the version that is online.

What the app does is described in [Architecture](docs/architecture.md#security). What it leaves to you:

- **Boards are not encrypted**, neither in the browser nor in an exported file. Whoever can use your browser profile, or gets
  the file, can read them.
- **There are no accounts and no rights.** Names on comments and moves are what someone chose. Whoever has a file can change
  everything in it, the history included.
- **The domain is shared.** Other sites under the same domain, such as other projects under the same `github.io` address,
  can technically read and change the same storage. Host the app on a domain of its own if that matters to you.
