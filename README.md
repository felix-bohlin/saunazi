# Saunazi

A chill, absurd pixel-art sauna game set at the floating bastu at Hornstull, Stockholm. Keep the löyly perfect and the vibe chill, while WW2 Nazis show up to snap towels at your guests' butts. Steam them out.

Plays the same with a mouse, on tablets and on phones.

## Stack

- Game: TypeScript, [Phaser 4](https://phaser.io/), Vite.
- UI: [opui](https://opui.dev/) (`opui-css`), plain HTML flavour, vendored from the `feat/new-components-and-fixes` branch of [felix-bohlin/ui](https://github.com/felix-bohlin/ui).
- Server: a Cloudflare Worker with static assets, [Hono](https://hono.dev/) and D1.

## Develop

```bash
pnpm install
pnpm dev
```

`pnpm dev` serves the game and the `/api` Worker together. Copy `.dev.vars.example` to `.dev.vars` first; the Worker reads `PIN_PEPPER` from it.

| Script             | Does                                                                 |
| ------------------ | -------------------------------------------------------------------- |
| `pnpm check`       | Format check, lint, typecheck, tests and build                       |
| `pnpm e2e`         | Playwright tests on desktop, iPad and iPhone profiles                |
| `pnpm opui:update` | Re-vendors opui from its branch (pass another branch as an argument) |
| `pnpm replay`      | Replays a debug log as a timeline                                    |
| `pnpm test`        | Unit tests (Node) and Worker tests (workerd)                         |

## Debug log

"Copy debug log" on the title, pause and results screens copies a log of the night: the seed, every command with its tick, taps and keys, pauses, errors and the device. The game keeps the latest log in the browser, so it survives a reload.

The simulation is deterministic, so the log rebuilds the night exactly. Save it to a file and replay it as a timeline:

```bash
pnpm replay night.log
```

"Continue night" on the title screen uses the same log to restore an unfinished night. It is not offered once the rules have changed enough that the log no longer replays.

Add `--at 42.5` to also print the full state at that second. If the rules have changed since the log was made, the replay says where it stops matching and which commit to check out.

## opui

`vendor/opui-css.tgz` is packed from the branch named in `vendor/opui-css.version`. `pnpm opui:update` clones the branch again, packs it and reinstalls. Problems found in opui while building the game are listed in [docs/opui-issues.md](docs/opui-issues.md).

## Deploy

The build writes Cloudflare's build output to `.cloudflare/output`, and `cf deploy` uploads it. The D1 database is created on the first deploy, and the Worker creates its tables itself.

Sign in once:

```bash
npx cf auth login
```

The first deploy also uploads the PIN pepper. Put a long random `PIN_PEPPER="..."` in `.prod.vars` (git ignores it), then:

```bash
pnpm build && npx cf deploy --prebuilt --secrets-file .prod.vars
```

Later deploys:

```bash
pnpm deploy
```
