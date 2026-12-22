# Three Ladles, No More

_Tre skopor, inte fler._ A murder mystery in pixel art, set at the floating bastu at Hornstull, Stockholm, on the night of the first ice in November 1943. You are the keeper, the one nobody notices. The game is in Swedish and made for a phone held upright.

The story bible is in [docs/story/three-ladles.md](docs/story/three-ladles.md). It spoils everything.

## Stack

- Game: TypeScript, [Phaser 4](https://phaser.io/), Vite.
- UI: [opui](https://opui.dev/) (`opui-css`), plain HTML flavour, vendored from the `feat/new-components-and-fixes` branch of [felix-bohlin/ui](https://github.com/felix-bohlin/ui).
- Hosting: a Cloudflare Worker with static assets.

## Develop

```bash
pnpm install
pnpm dev
```

| Script             | Does                                                                 |
| ------------------ | -------------------------------------------------------------------- |
| `pnpm check`       | Format check, lint, typecheck, tests and build                       |
| `pnpm e2e`         | Playwright tests                                                     |
| `pnpm opui:update` | Re-vendors opui from its branch (pass another branch as an argument) |
| `pnpm test`        | Unit tests (Node) and Worker tests (workerd)                         |

The address takes a few options for testing: `?from=ch3` starts at a chapter (`ch1` to `ch6`, `dawn` or `epilogue`), `&name=Saga` sets the keeper's name, `&auto` plays by itself and `&speed=12` shortens the waits.

## Saves and the log

The game saves at the start of every chapter, in the browser.

"Kopiera logg", at the bottom of Förklädet and on the start and end screens, copies a plain-text log: every line, choice, clue and tap, any errors, and what the story was waiting for. It keeps the last 800 events and survives a reload.

## opui

`vendor/opui-css.tgz` is packed from the branch named in `vendor/opui-css.version`. `pnpm opui:update` clones the branch again, packs it and reinstalls. Problems found in opui while building the game are listed in [docs/opui-issues.md](docs/opui-issues.md).

## Deploy

Every push to `main` deploys to Cloudflare once the checks pass (the `deploy` job in `.github/workflows/ci.yml`). It needs the repository secrets `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` and `PIN_PEPPER`, under Settings → Secrets and variables → Actions.

The D1 database and `PIN_PEPPER` belong to the sauna shift game that used to live here. Nothing uses them now, but they stay configured so that its accounts and scores are kept. The game itself is in the git history, up to `ffc2b77`.
