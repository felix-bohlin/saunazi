# For agents

- **Before you add, reword or translate anything the player reads**, in Swedish or English, follow [the writing-lines skill](.agents/skills/writing-lines/SKILL.md). A single new line counts.
- The words for how the game is told and played are in [CONTEXT.md](CONTEXT.md), and how the code works is in [README.md](README.md).

Skills live in `.agents/skills/`. `.claude/skills/` links to them, for Claude Code, so a new skill needs a link there.

After each edit, run what is quick and fits the change, and `pnpm check` once at the end:

- `pnpm lint` and `pnpm typecheck` take about a second each, and `pnpm format` fixes the layout.
- `pnpm exec vitest run tests/unit/night.test.ts` runs one test file. Some tests read the source as text, so `--changed` can miss them.
