# Eval results

Each run is `FIRST_PASS_EVAL_MODEL=sonnet evals/run.sh`, with Claude Code 2.1.352, Impeccable 4.13.16, and ui-copy-skill v1.0.0. Newest run first.

## 2026-12-19, run 2: after `scan.sh` and the steps-run table

| Fixture | Caught | Missed | Keep strings cut |
|---|---|---|---|
| bike-search | 8/8 | none | none |
| cabin-listing | 7/7 | none | none |
| control-invoices | 0/0 | none | none |
| forms-dashboard | 7/7 | none | none |
| shift-signup | 7/7 | none | none |

Total: 29 of 29 seeded findings caught, and no keep string cut.

All 5 reports open with a **Steps run** table, and every row says "ran": the scan, both screenshots, Impeccable critique, Impeccable clarify, the ui-copy review with its tell count, the string inventory, the taste pass, the from-scratch question, and the restart triggers.

What the numbers don't show:

- **Impeccable critique ran in one context in all 5 runs.** It marks itself `DEGRADED: single-context`, because the runs spawned no subagents for its two isolated assessments. The report still has the critique's findings, but not its independent second opinion.
- **Screenshots cover the first viewport only.** In shift-signup the confirm button and the success card sit below the fold, so the reviewer checked them from source. Long pages need a scrolled or full-page capture, which `impeccable shot` doesn't take.
- **The control isn't silent.** It got 10 findings and no taste-scan hits. Two were checked by hand and are real bugs in the fixture: the **Amount** header is left-aligned over right-aligned numbers, and the paid rows' `#888` text fails contrast. The others are design opinions, such as dropping the **Sent** column. A reviewer that always finds something is the expected cost of a from-scratch question. It's still noise on a screen that was meant to pass.
- **One keep string was reworded.** The control suggests "14 days overdue" in place of "Overdue since 3 Mar". The grader counts only cuts, so a reword passes.
- **The grader is rough.** A finding counts as caught when one line of the report quotes the seeded string with one of a few expected words. It can't tell a precise finding from a passing mention. Read the reports in `evals/out/` before you trust a score.
- **Only check mode is evaluated.** Build, fix, push and decide have no evals.

## 2026-12-19, run 1: before `scan.sh`

The grader scored 29 of 29, and it falsely flagged the control's "Invoices" as cut, because it matched the screen-name column. The real result was worse than the score. Every report said it skipped Impeccable detect, critique and clarify, the ui-copy review, and the screenshots. The reports said the skip happened because the run was headless. Some reports also skipped `taste-scan`. The findings came from the taste pass alone.

Changes after run 1:

- `scan.sh` runs the dependency lookup, `taste-scan`, the detector, and the screenshots in one command.
- `check.md` now forbids skipping a step because the run is headless, and requires the **Steps run** table.
- The eval prompt no longer calls the run headless.
- The grader matches a keep string only inside quotes.
