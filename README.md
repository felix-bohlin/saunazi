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
| `pnpm check`       | Format check, lint, typecheck, tests and build, all at once          |
| `pnpm e2e`         | Playwright tests                                                     |
| `pnpm opui:update` | Re-vendors opui from its branch (pass another branch as an argument) |
| `pnpm replay`      | Plays a pasted log again and takes screenshots                       |
| `pnpm test`        | Unit tests (Node) and Worker tests (workerd)                         |

The address takes a few options for testing: `?from=ch3` starts at a chapter (`ch1` to `ch6`, `dawn` or `epilogue`), `&name=Saga` sets the keeper's name, `&lang=en` or `&lang=sv` picks the language, `&auto` plays by itself and `&speed=12` shortens the waits.

## Languages

The story is written in Swedish, in the code. Its English is in `src/english/`, looked up by the Swedish text, so a line that has been added or reworded in Swedish needs its English there too. `tests/unit/english.test.ts` lists what is missing and what is no longer used.

How to write lines that sound native in both is in [the writing-lines skill](.agents/skills/writing-lines/SKILL.md), which any agent or person can follow.

Only what is shown is translated (`t` in `src/language.ts`, and `fill` in the story). Saves and logs go by the Swedish, so a night can be continued in the other language and a log looks the same in both.

The game follows the browser the first time: Swedish for Swedish browsers, English for all others. The player can switch on the title screen, in the start menu and in the menu.

## Faces

Everything that is said comes with a face, or with one for each part of the line: `story.say("agda", "Tre skopor, inte fler,‖ lilla vän.", ["calm", "surprised"])`. The parts are what is between the silences of a line (`‖`), or its sentences if it has none, and the last face stays. The English has to have as many parts, which a test looks after. `src/feelings.ts` lists the feelings, `scripts/art/faces.ts` draws them, and `src/portrait.ts` moves the mouth to the words.

The faces are the heads from the sauna, one pixel wider, so that there is skin between the features and the outline. Mouths, lids and brows have colors of their own for the same reason: whatever has the color of the outline and touches it is read as a part of it.

Only the mouth and the chin move while someone talks, and no faster than an eye can follow. A head that leans in or jumps does so by whole pixels within its frame, since a picture that is turned, stretched or moved by less gets smeared.

While the player is asked who lies, no face may tell, so the nervous ones are not allowed there. A test looks after that.

## Shouts

Five characters lose their manner of speaking once each in the night, and shout in plain words with an animated face that goes too far (`story.outburst`, `src/shouts.ts`). It is only funny while it is rare, so a test holds everyone to one. The faces are drawn in `scripts/art/expressions.ts`, along with some that are not in the night.

## The size of the text

The text of the night is large unless the player picks "Liten" or "Störst" under "Text i spelet" in the menu (`src/text-size.ts`). It sets the size of the root, so what belongs to the night is measured in `rem`. A test holds the text to that, except for the shouts that fill the screen. The start screens, the menu and the boxes opened from them look the same whatever is picked, so they are measured in `px`.

Someone who has not played in this browser before gets to pick the size, the speed and less motion after "Börja", before the night starts (`setUp` in `src/story.ts`). One tap on "Fortsätt" leaves it all as it is.

Two fingers zoom in anywhere, so nothing may have `touch-action: none`. Use `pinch-zoom` for what is dragged, and `pan-y pinch-zoom` for what scrolls.

## Without seeing or pointing

- What is said, heard and shown is told to screen readers as it happens (`story.tell`, `src/aloud.ts`). Something new that is only seen has to be told there too.
- What is tapped in the scene is there as buttons as well, which come up for those who tab to them. The focus goes along with the story for those who play from button to button (`src/reach.ts`).
- With reduced motion on, nothing flashes, shakes or bounces. The device can ask for it, and the player can turn it on or off with "Mindre rörelse" (`src/motion.ts`). Style sheets go by `:root.is-still`, and code by `lessMotion()`.

## The pace

Under "Textens fart" in the menu the player picks how fast lines are written out, and "Bläddra av sig själv" turns them once there has been time to read (`src/pace.ts`). The silences that are written into a line (`‖`) last as long at every speed.

Everything that is said is remembered in the browser, also when the player starts over (`src/seen.ts`). The button "Spola fram" is only there for those who turn it on in the menu. When something comes up that they have seen, it skips ahead: lines go by, walks and waits are eight times as fast, and chores are done for them. It stops at a tap, at anything new, at puzzles, before listening in the dark and before the scenes at the end. It waits at choices, and at chores where there is someone new to look at. Lines go by at 180 ms each and no faster, since light and dark boxes in turn would flash.

## Saves and the log

Every move the player makes is recorded in the browser: taps, choices, evidence, looks. "Fortsätt" puts the chapter's beginning back and plays the moves again, without waiting, so the player lands where they made their last one (`src/moves.ts`). Each move carries a fingerprint of what it answered. A line, title or task that has been reworded since still counts, since there was only one way to answer it. If a choice or a question about evidence has changed, or the order has, the story stops at the first move that no longer fits, and the player goes on from there.

Once the player has come to an ending, "Välj kapitel" on the start screens and the end card lets them begin at any chapter, or as it gets dark (`src/spots.ts`). The night is then as it was the last time they came there, choices and clues included, but what they guessed wrong is forgotten. A chapter that the browser has not kept begins as if they had been kind to everyone.

"Kopiera logg", under "Felsökning" in the menu, copies a plain-text log: every line, choice, clue and tap, any errors, and what the story was waiting for. "Visa logg" shows the same text, to select and copy by hand. It also comes up when copying fails, and the log then ends with why. The log keeps the last 800 events and survives a reload. Its `replay` line holds the moves of the whole night.

"Något är fel här", in the same place, lets the player write what is wrong. The note is marked in the log at the moment they opened the menu.

## Statistics and /dev

The game tells how a night goes, so that it can be made better: chapters begun, answers, wrong guesses, uses of "Tänk efter", endings, errors, where the player put it away, and notes from "Något är fel här". `src/stats.ts` sends it to `POST /api/play`, and the worker keeps it in the D1 tables `play_visits` and `play_events`, which it makes itself. The tables from the old shift game are left alone.

- Every visit has a made-up id that is gone when the player leaves the page, so visits cannot be tied together. It is only kept when the game itself opens the page again, to change language or go to the start screen, since that is still the same visit. The keeper's name and the network address are never kept.
- A visit is deleted 90 days after it was last heard from, the next time someone plays.
- The player can turn it off in the menu, under "Statistik". Global Privacy Control turns it off too. Nights opened with `?from` or `?auto` are not counted, and neither are robots and browsers that a program steers, unless `stats` is added to the address.
- A visit begins with `open` on the start screen, and `start` comes once the player begins. Someone who leaves before that is a visit, but did not play.

`/dev` shows it all, for a period, a device and a language, with a button that copies a report to paste into a language model. It also jumps to a chapter.

Opening `/dev` stops the counting of that browser at that address, unless it has been turned on again under Tools or in the game's menu. A visit of your own that was counted anyway can be left out under Visits. It is then listed in `play_mine`, and can be counted again.

The same report is at `/api/dev/report.md?days=30`, with the header `Authorization: Bearer <DEV_KEY>`.

The page needs the secret `DEV_KEY`, at least 16 characters. Add it as a repository secret and deploy. Without it the page stays closed. When developing, copy `.dev.vars.example` to `.dev.vars`.

## Loading

`src/boot.ts` is what the page runs. It fetches the English only for those who play in it, and then starts the game. `scripts/preload.ts` has the page ask at once for everything the start screen needs, and the rest is fetched when that screen is up.

- Only the parts of Phaser that are listed in `src/phaser.js` are included, but its types are those of the whole. If something in Phaser is not a function when the game runs, add its file there.
- The pictures have a version in their address (`src/asset.ts`), so a browser that has them does not ask for them again until one is redrawn.

## The share card

`public/preview.png` is the picture shown with a link to the game. It is the start screen without its buttons, so take it again with `pnpm share-card` when that screen changes, and raise the `v` after `preview.png` in `index.html`, since chats keep the picture they have seen.

## Crawlers

`public/robots.txt` asks AI crawlers to stay away and lets everyone else in, search engines and link previews included. New ones turn up now and then; [ai.robots.txt](https://github.com/ai-robots-txt/ai.robots.txt) keeps a list. It is only a request, so a crawler can ignore it.

## Offline

The game can be put on the home screen (`public/app.webmanifest`). A build also writes a service worker (`scripts/offline.ts`) that keeps every file a player needs, so the game opens without a connection. It only runs in a build, so try it with `pnpm preview`.

To see what the player saw, save a pasted log to a file and replay it:

```bash
pnpm replay log.txt
```

That takes a screenshot of the moment the log was copied and of every note in the chapter, in `replays/`, with the player's own screen size. `--list` prints every step instead, `--chapter ch2` picks another chapter, `--step 14` or `--find "Kasta på"` another moment, and `--all` takes a screenshot of every step. It runs in Chromium with the code that is checked out, and says so if the log came from another build.

## opui

The game fetches only the parts of opui that are listed in `src/ui.css`, so a new component has to be added there.

`vendor/opui-css.tgz` is packed from the branch named in `vendor/opui-css.version`. `pnpm opui:update` clones the branch again, packs it and reinstalls. Problems found in opui while building the game are listed in [docs/opui-issues.md](docs/opui-issues.md).

## Deploy

Run `pnpm check` before opening a pull request, since GitHub does not check it. To have it checked there anyway, run the CI workflow on its branch by hand.

Every push to `main` deploys to Cloudflare once the checks pass (the last step in `.github/workflows/ci.yml`). It needs the repository secrets `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` and `PIN_PEPPER`, under Settings → Secrets and variables → Actions.

The game is at [bastumord.com](https://bastumord.com), which is tied to the worker in the Cloudflare dashboard. Its `workers.dev` address is closed in `cloudflare.config.ts`.

`DEV_KEY` is optional, and opens [/dev](#statistics-and-dev).

`PIN_PEPPER` and the other tables in the D1 database belong to the sauna shift game that used to live here. Nothing uses them now, but they stay so that its accounts and scores are kept. The game itself is in the git history, up to `ffc2b77`.
