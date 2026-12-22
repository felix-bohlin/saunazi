# Saunazi

A chill, absurd pixel-art sauna game set at the floating bastu at Hornstull, Stockholm. Keep the steam perfect and the vibe chill, while WW2 Nazis show up to snap towels at your guests' butts. Steam them out.

Plays the same with a mouse, on tablets and on phones. Held upright, a phone gets its own layout: a camera that follows the host and swings to trouble, arrows for vibe-killers off-screen, and a thumb dock of big action buttons.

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

"Continue shift" on the title screen uses the same log to restore an unfinished shift, and its score can still be posted. It is not offered once the rules have changed enough that the log no longer replays.

Add `--at 42.5` to also print the full state at that second. If the rules have changed since the log was made, the replay says where it stops matching and which commit to check out.

Three Ladles (`/ladles`) has its own log, in Swedish under Förklädet → "Kopiera logg". It is plain text: every line, choice, clue and tap, and what the story was waiting for.

## Leaderboard

Anyone can play without an account. An account (a username and a 4–8 digit PIN) is only needed to post scores.

- Each shift starts with `POST /api/runs`, which hands out the seed. When the shift ends, the game sends its taps, and the Worker replays the whole shift with the same simulation to check the score. In production a run that ends faster than real time is refused (`MIN_PLAY_RATIO`). Without a connection the game falls back to a local seed and the shift just isn't posted.
- A guest can log in on the results screen and claim the shift within 30 minutes.
- Boards: one per shift, the endless shift, and the campaign total (your best scores per shift, added up). The top 50 are cached for 30 seconds.
- PINs are hashed with PBKDF2-SHA256 (100,000 iterations) plus an HMAC pepper. Five wrong PINs lock a name for 15 minutes, doubling each time, and logins and runs are rate limited per IP. The session cookie is `HttpOnly` and `SameSite=Strict`.
- Names are 3–16 characters of `a–z`, `0–9` and `_`, checked against the blocklist in `shared/accounts.ts`.

Hashing a PIN takes about 20 ms of CPU, and replaying a shift 10–40 ms. That is more than the 10 ms the Workers Free plan allows per request, so run it on Workers Paid.

## opui

`vendor/opui-css.tgz` is packed from the branch named in `vendor/opui-css.version`. `pnpm opui:update` clones the branch again, packs it and reinstalls. Problems found in opui while building the game are listed in [docs/opui-issues.md](docs/opui-issues.md).

## Deploy

Every push to `main` deploys to Cloudflare once the checks pass (the `deploy` job in `.github/workflows/ci.yml`). It needs three repository secrets, under Settings → Secrets and variables → Actions:

| Secret                  | Value                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account ID                                                                       |
| `CLOUDFLARE_API_TOKEN`  | An API token from the "Edit Cloudflare Workers" template, plus Account → D1 → Edit               |
| `PIN_PEPPER`            | A long random string, e.g. from `openssl rand -hex 32`. Never change it: every PIN depends on it |

The D1 database is created on the first deploy, and the Worker creates its tables itself. The Worker refuses logins if `PIN_PEPPER` is missing or shorter than 16 characters.

To deploy from your own computer instead, sign in once with `npx cf auth login`, put the same `PIN_PEPPER="..."` in `.prod.vars` (git ignores it), then:

```bash
pnpm build && npx cf deploy --prebuilt --secrets-file .prod.vars
```
