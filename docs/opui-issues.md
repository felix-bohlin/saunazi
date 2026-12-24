# opui upstream issues

Problems and gaps found while building Saunazi on `opui-css` from the `feat/new-components-and-fixes` branch, plain HTML flavour (`vendor/opui-css.version` has the commit, 94308c7 at the time of writing). Each entry has what happened, how to reproduce it and a suggested fix.

## 1. Toasts block taps on the content under them

**What happened.** The toaster's `<ol popover="manual">` and its `li` callouts take pointer events over their whole box. In a full-screen game the tip toast sat over the woodpile, and taps on the woodpile hit the toast instead. Nothing in the docs mentions a pass-through mode.

**Reproduce.**

1. Put a toaster over an interactive canvas.
2. Call `toast("Tip")`.
3. Tap the canvas where the toast is. The tap lands on the `li.ui-callout`.

**Suggested fix.** Add a modifier such as `.ui-passthrough` on `.ui-toaster`: `pointer-events: none` on the `ol` and `li`, and `pointer-events: auto` on the close and action buttons. Saunazi does this in `src/styles/game.css` (`#tips`).

## 2. A toaster can't be placed relative to a container

**What happened.** The stack is `position: fixed` in the top layer. Its insets are measured from the viewport, so its position can't follow a letterboxed 16:9 stage, an embedded widget or a panel. On a wide phone the toast centres on the viewport, not on the stage.

**Reproduce.** Put a toaster inside a centred element narrower than the viewport, with `.ui-align-center`. The toast centres on the viewport, not on the element.

**Suggested fix.** Either:

- an in-flow mode (no popover) that positions the stack against the nearest positioned ancestor, or
- documented `--_inset-block` and `--_inset-inline` hooks, plus an anchor-positioning option (`position-anchor`) so the stack can follow an element.

## 3. No scale token for font sizes

**What happened.** The font-size tokens are fixed `rem` values (`--ui-font-size-100: 0.75rem` …). `--ui-density` scales controls and `--ui-space-scale` scales spacing, but text has no matching scale. A HUD over a scaled canvas needs text that follows the container, for example with `cqh` units. To do that, Saunazi derives the root `font-size` from the viewport, which also scales every other `rem` on the page.

**Reproduce.** Set `--ui-density: 2` on a `.ui-scope`. Controls grow and their text stays the same size.

**Suggested fix.** Add a `--ui-font-scale` primitive, defaulting to `1`. Multiply each `--ui-font-size-*` token by it, and re-derive it on `.ui-scope` like density, so `.ui-scope { --ui-font-scale: 1.4 }` or a `cqh`-based value works.

## 4. A Rating with a `max` other than 5 needs `--_max` too, and the HTML docs don't say so

**What happened.** `rating.css` reads `max` through typed `attr()` where the browser supports it, and otherwise falls back to `--_max` (default `5`). In a browser without typed `attr()`, a plain `<meter class="ui-rating" max="3">` draws five stars. The props list names `--_max`, but the HTML example and notes only show `max`, so a hand-written meter is easy to get wrong.

**Reproduce.** In a browser without typed `attr()`, render `<meter class="ui-rating" max="3" value="2" aria-label="2 of 3">`. It shows five stars.

**Suggested fix.** Add a line to the HTML notes ("set `style="--_max: N"` with `max` when N isn't 5"). Or have the `npx opui-css check` rule warn about a `ui-rating` whose `max` isn't 5 and that has no `--_max`.

## 5. Importing `imports.css` logs a Chromium deprecation warning on every page

**What happened.** `css/compat/anchor.css` and `css/compat/copy.css` set `position-visibility: anchors-visible` inside `@supports not (position-visibility: anchor-visible)`. Chromium still parses it and logs "The `position-visibility: anchors-visible` value has been deprecated" on every page that loads `imports.css`, even pages with no tooltip or copy button. The source comment already notes this. It shows up as noise in every app's console, and in e2e logs that fail on console warnings.

**Reproduce.** Load any page that imports `opui-css/css/imports.css` in Chromium and open the console.

**Suggested fix.** Move these two rules into an opt-in `compat/firefox-anchor.css`, or into a separate layer file the docs say to import only when Firefox support for tooltips matters. Writing the value through a custom property (`position-visibility: var(--_anchors-visible)`) might also avoid the parse-time warning, since the rule never applies in Chromium. That's untested.

## 6. `.ui-card-link` only resets link styles, so a card whose action is a button looks broken

**What happened.** The card docs say to put `.ui-card-link` on one link to make the whole card clickable. The rule sets only `color` and `text-decoration`, plus the stretched `::after`. A card that starts an in-app action, like the night list in Saunazi, should use a `<button>`, not a link with a fake `href`. With `.ui-card-link` on a button, the browser's default button background, border, padding and font stay. A disabled button also gets no "not allowed" cursor or faded card.

**Reproduce.** Render `<div class="ui-card"><hgroup class="ui-header"><h3><button class="ui-card-link" type="button">Night 2</button></h3></hgroup></div>`. The heading shows a grey native button.

**Suggested fix.** Reset `background`, `border`, `font`, `padding` and `text-align` in `:where(.ui-card-link)`. Then style `.ui-card:has(.ui-card-link:disabled)` like other disabled controls. Document that a button is fine for actions that aren't navigation.

## 7. An open drawer leaves an empty strip at the edge of a page that never scrolls

**What happened.** While a modal dialog or drawer is open, `css/utils.css` sets `scrollbar-gutter: stable` on `html`, so that a page with a scrollbar doesn't move when it is locked. Saunazi has `overflow: hidden` on `html` and never shows a scrollbar. With classic scrollbars, as on Windows, opening the drawer then makes room for one: the page moves to the side, and a `.ui-inline-end` drawer stops short of the edge of the screen.

**Reproduce.** Set `html { overflow: hidden }` and open a `.ui-drawer.ui-inline-end` in a browser with classic scrollbars.

**Suggested fix.** Mention in the drawer and dialog docs that a page that never scrolls needs `html { scrollbar-gutter: auto }`, which is what Saunazi does. Or read the value from a token that such a page can set.
