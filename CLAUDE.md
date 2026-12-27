# Adroit

This repository holds three things:

- **`ADROIT.md`** — the methodology. Read it first, in full: it is how to read and work in the
  ledger, and it is not part of any ledger.
- **`ledger/`** — the ledger of the adroit ledger UI (`product/ui/` under `story:ui`, and the UI's
  `engineering/`). It is worked under ADROIT.md like any adopting project's ledger.
- **`seed/`** — the template of default engineering decisions a new project copies from
  (ADROIT.md, The engineering seed). It binds nothing in this repository.

## Tools

- `node tools/dump.mjs --scope <id|path>` — the agent read; `--subtree`, `--referrers`,
  `--maintenance`, `--interactions` as ADROIT.md, The tools describes.
- `node tools/server.mjs --check` — validate `ledger/`; exit 1 on any error. `--citations`,
  `--diff [ref]`, `--open`.
- `node --test tools/ledger.test.mjs tools/migrate.test.mjs` — the tools' own tests.

These are the only copy of the tools. An adopting project runs them from here through `ADROIT_DIR`,
or from the installed package (ADROIT.md, The tools); a tool change is made here, never in a project.

## The app

The ledger UI lives in `app/` (`app/shared`, `app/server`, `app/web`), and the whole repository is
one package, `adroit`, that another app installs to host the UI (`ui:hosted-by-any-app`):

- `adroit/core` — `ledgerService(dir)`: every read and write of one ledger directory, no HTTP.
  adroit's own server (`app/server/src/app.ts`) maps its routes onto it; a host maps its own protocol.
- `adroit/react` — `<LedgerExplorer client={…} />`, with `fetchClient()` for adroit's own server. The
  explorer reaches a ledger only through the client it is given.
- `adroit/styles.css` and `adroit/theme.css` — the layout, scoped under `.adroit`, and the default
  colours and type, which a host replaces by setting the same variables.
- `adroit/shared` — the shapes that cross between the two.


- `npm run app` — build and serve on port 4181.
- `npm run dev` — dev servers.
- `npm test` — build, tool, server and web tests, dead-export check.

Code cites decisions with `@DecisionRef <id>` and marks unresolved questions `@DecisionGap`.
