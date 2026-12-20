# Agent conventions

This repo is an agent skill, mostly markdown. The skill lives in `skills/first-pass/`. Read its `SKILL.md` before changing anything in it.

## Rules

- **Keep the repo generic and public.** No client, employer or personal project names, no email addresses, no local paths, and no thread or chat ids. Every example is invented, in a field unrelated to where the feedback came from. `pnpm check:skill` catches emails and home paths, not names, so check names yourself.
- **The prompts ship word for word.** Don't edit the template or example in `skills/first-pass/prompts/`. `pnpm check:skill` fails when one changes.
- **Call dependencies, don't copy them.** `first-pass` calls Impeccable and ui-copy-skill by name. Don't paste their rules into this repo. When a rule here overrides one of theirs, list it under **Overrides** in `taste.md`.
- **Pins move together.** The Impeccable version and the ui-copy-skill tag and commit live in `skills/first-pass/scripts/setup.sh`. Update the README in the same commit.
- **taste.md holds patterns only.** One-off fixes never go in. New patterns need the owner's approval and follow the format at the end of the file.
- **Every check needs a reason.** Write rules with criteria for both directions, so they aren't over-applied.
- **Plain markdown paths.** The skill must work when a non-Claude agent is told to read `SKILL.md`. Use relative links and plain file paths, and don't depend on features one agent has.

## Writing

Write for a tired engineer on the first read. Short active sentences in present tense, "you" where it fits. Real names in code font, UI elements in bold. Sentence-case headings, serial commas, and periods instead of semicolons or em dashes. No filler, hedging or buzzwords.

## Checks

- `pnpm check` runs the full gate: markdownlint, shellcheck, Biome, `check-skill`, and `check-evals`. The pre-push hook runs it, and so does CI.
- The pre-commit hook blocks env files and keys and lints staged files.
- Commits follow Conventional Commits with these scopes: `skill`, `taste`, `prompts`, `setup`, `evals`, `docs`, `tooling`, `deps`.
- A change to `taste-scan.mjs` or a fixture needs `pnpm check:evals` to pass. A change to what `check` does needs a local run of `evals/run.sh`, recorded in `evals/RESULTS.md` with its misses.
