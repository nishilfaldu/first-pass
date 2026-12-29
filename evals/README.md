# Evals

Small screens seeded with the failures in [taste.md](../skills/first-pass/taste.md), used to test `/first-pass check`. They take the place of unit tests: the thing under test is a prompt, so the test is a run of a model.

## Fixtures

Each folder in `fixtures/` holds one screen:

- `index.html`: a static screen with seeded failures.
- `brief.md`: who it is for, the feeling, and the "great" checks.
- `expected.json`: the seeded findings, how to recognise each one in a report, and strings the check must keep.

| Fixture | Seeded failures |
|---|---|
| `bike-search` | Eyebrow label, subtitle that restates the title, search label that repeats its placeholder, "87 of 577" count, a timing, a method name, a filter dump, a decorative badge |
| `forms-dashboard` | "Synthetic" notice, three names for forms, counts that disagree, "Published version 1", "Initial" next to "Version 2", traffic-light pills, a storage detail |
| `cabin-listing` | Slogan heading, rust-tinted pills, a heavy tinted panel, "Click any photo to enlarge", persistent status text, a listing ID, a pointless sort control |
| `shift-signup` | Form title on every card, a length hint and invented limit, a placeholder that repeats its label, a pointless sort control, status narration, an engine name, a reference code |
| `tool-loans` | A badge for the normal state, an arrow on a button, a section that can't apply, a toast that repeats a switch, a raw status value, a sparkle icon, two date formats, a small "View" link per row, left-aligned amounts, a second tab with another width and heading. The tabs and the switch work. |
| `control-invoices` | None. A clean screen, to catch false positives. |
| `control-tool-loans` | None. The clean twin of `tool-loans`, full of near misses that the check must keep. |

## What CI checks

CI can't run a model. `pnpm check:evals` checks that every fixture is well formed, and runs the deterministic part: `taste-scan` must catch every finding that `expected.json` marks with a `scan` rule, flag no keep string, and find nothing on the controls. It also runs the snippets in `scan-cases.json`, which show where a rule must fire and where it must not. Fixtures are HTML, so the snippets are the only test of the JSX paths.

## Run the evals locally

You need the `claude` CLI and `first-pass` installed with `./install.sh`.

```sh
evals/run.sh                  # every fixture, in parallel
evals/run.sh bike-search      # one fixture
FIRST_PASS_EVAL_MODEL=sonnet evals/run.sh
FIRST_PASS_EVAL_SKILL_DIR=skills/first-pass evals/run.sh   # this checkout
```

By default a run tests the installed skill. In a git worktree that is another copy, so set `FIRST_PASS_EVAL_SKILL_DIR`. Each report then quotes the skill path it used.

Each run copies the fixture's `index.html` and `brief.md` to a temporary folder, without `expected.json`, and runs `/first-pass check index.html` in a fresh headless session with Edit and Write disallowed. Reports go to `evals/out/`. Then `grade.mjs` prints a table.

The grader is rough. A finding counts as caught when one line of the report quotes it and uses one of its expected words. Read the reports before you record results in [RESULTS.md](RESULTS.md), including the misses.

## Add a fixture

1. Make a folder in `fixtures/` with the three files.
2. Write the failure in an invented field, never a real project.
3. Mark a finding with `"scan": "<rule>"` only when `taste-scan` should catch it.
4. For a new `taste-scan` rule, add hits and misses to `scan-cases.json`.
5. Run `pnpm check:evals`, then `evals/run.sh <name>`.
