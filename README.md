# Döden på översta bänken

_Death on the Top Bench._ A murder mystery in pixel art, set at the floating bastu at Hornstull, Stockholm, on the night of the first ice in November 1943. You are the keeper, the one nobody notices. The game is in Swedish and English and made for a phone held upright.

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
| `pnpm replay`      | Plays a pasted log again and takes screenshots                       |
| `pnpm test`        | Unit tests (Node) and Worker tests (workerd)                         |

The address takes a few options for testing: `?from=ch3` starts at a chapter (`ch1` to `ch6`, `dawn` or `epilogue`), `&name=Saga` sets the keeper's name, `&lang=en` or `&lang=sv` picks the language, `&auto` plays by itself and `&speed=12` shortens the waits.

## Languages

The story is written in Swedish, in the code. Its English is in `src/english/`, looked up by the Swedish text, so a line that has been added or reworded in Swedish needs its English there too. `tests/unit/english.test.ts` lists what is missing and what is no longer used.

Only what is shown is translated (`t` in `src/language.ts`, and `fill` in the story). Saves and logs go by the Swedish, so a night can be continued in the other language and a log looks the same in both.

The game follows the browser the first time: Swedish for Swedish browsers, English for all others. The player can switch on the title screen, in the start menu and in the menu.

## Saves and the log

Every move the player makes is recorded in the browser: taps, choices, evidence, looks. "Fortsätt" puts the chapter's beginning back and plays the moves again, without waiting, so the player lands where they made their last one (`src/moves.ts`). Each move carries a fingerprint of what it answered. A line, title or task that has been reworded since still counts, since there was only one way to answer it. If a choice or a question about evidence has changed, or the order has, the story stops at the first move that no longer fits, and the player goes on from there.

"Kopiera logg", in the menu and on the start and end screens, copies a plain-text log: every line, choice, clue and tap, any errors, and what the story was waiting for. It keeps the last 800 events and survives a reload. Its `replay` line holds the moves of the whole night.

"Något är fel här", in the menu, lets the player write what is wrong. The note is marked in the log at the moment they opened the menu.

## Offline

The game can be put on the home screen (`public/app.webmanifest`). A build also writes a service worker (`scripts/offline.ts`) that keeps every file, so the game opens without a connection. It only runs in a build, so try it with `pnpm preview`.

To see what the player saw, save a pasted log to a file and replay it:

```bash
pnpm replay log.txt
```

That takes a screenshot of the moment the log was copied and of every note in the chapter, in `replays/`, with the player's own screen size. `--list` prints every step instead, `--chapter ch2` picks another chapter, `--step 14` or `--find "Kasta på"` another moment, and `--all` takes a screenshot of every step. It runs in Chromium with the code that is checked out, and says so if the log came from another build.

## opui

`vendor/opui-css.tgz` is packed from the branch named in `vendor/opui-css.version`. `pnpm opui:update` clones the branch again, packs it and reinstalls. Problems found in opui while building the game are listed in [docs/opui-issues.md](docs/opui-issues.md).

## Deploy

Every push to `main` deploys to Cloudflare once the checks pass (the `deploy` job in `.github/workflows/ci.yml`). It needs the repository secrets `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` and `PIN_PEPPER`, under Settings → Secrets and variables → Actions.

The D1 database and `PIN_PEPPER` belong to the sauna shift game that used to live here. Nothing uses them now, but they stay configured so that its accounts and scores are kept. The game itself is in the git history, up to `ffc2b77`.
