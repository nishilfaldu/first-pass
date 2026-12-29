# Eval results

Each run is `FIRST_PASS_EVAL_MODEL=sonnet evals/run.sh`, with Claude Code 2.1.352, Impeccable 4.13.16, and ui-copy-skill v1.0.0. Newest run first.

## 2026-12-28, run 6: after stating the limit on date formats

| Fixture | Caught | Missed | Keep strings cut |
|---|---|---|---|
| bike-search | 8/8 | none | none |
| cabin-listing | 7/7 | none | none |
| control-invoices | 0/0 | none | none |
| control-tool-loans | 0/0 | none | none |
| forms-dashboard | 7/7 | none | none |
| shift-signup | 7/7 | none | none |
| tool-loans | 10/10 | none | none |

Total: 39 of 39 seeded findings caught, and no keep string cut by the grader's count.

Pattern 5 now says that "4 May" and "30 June" are one format. The control's report applies it. The tool-loans report still counts three formats where there are two. The runner also tells the session to scan from the fixture's folder, because one session in run 5 left its screenshots in the skill folder.

- **The control's clean score flatters it.** The report marks the repair notes line "Cut half", which the grader doesn't read as a cut. It rewords four more keep strings: "drill_manual.pdf", "Hand over", "Cancel the hold", and "Loan returned".
- **One run isn't a trend.** Runs 3 to 5 each cut two keep strings in this control, and nothing that changed before run 6 was about those strings.
- **The controls are still noisy.** control-tool-loans got 12 findings and control-invoices got 8, with no taste-scan hits.
- **`taste-scan` changed once more after this run**, in how it reads JSX. Its output on all seven fixtures is the same as in this run.
- **Still no clicks.** No session in runs 3 to 6 used a browser to act on a control, so that step is untested. The runner doesn't provide a browser tool.

## 2026-12-28, run 5: after a new JSX reader in `taste-scan`

| Fixture | Caught | Missed | Keep strings cut |
|---|---|---|---|
| bike-search | 8/8 | none | none |
| cabin-listing | 7/7 | none | none |
| control-invoices | 0/0 | none | none |
| control-tool-loans | 0/0 | none | Older loans →, Opening hours ↗ |
| forms-dashboard | 6/7 | counts-disagree | none |
| shift-signup | 7/7 | none | none |
| tool-loans | 10/10 | none | none |

Total: 38 of 39 seeded findings caught, and two keep strings cut.

Before this run, two loans in the control could share an address, and one loan could be returned twice. Both are fixed. The keep list gained "27 April".

- **The miss is real.** The report says "3 total" contradicts the two live rows. It never compares it with "4 forms", which is the seeded fault.
- **The control's dates were called mixed again.** The report says "30 April" and "4 May" are two formats, as in run 3.

## 2026-12-28, run 4: the loans control again, after fixing the fixture

| Fixture | Caught | Missed | Keep strings cut |
|---|---|---|---|
| control-tool-loans | 0/0 | none | Older loans →, Opening hours ↗ |

Run 3 found real faults in this control. The manual link led back to the list, returned loans never reached **History**, and a new loan got a due date the form never showed. The garden kit couldn't be returned, and four rows were split over two pages. These are fixed. The keep list didn't change. Only this fixture ran again.

- **It still isn't clean.** The report has 15 findings and no taste-scan hits. Some are real gaps, such as a toast that never closes and forms with no **Cancel**.
- **Neither keep string was cut for its arrow.** The report calls the paging an invented limit, and the opening hours no use to a volunteer. Both cuts are wrong by the fixture's keep list, and both are arguable.
- **Three more keep strings were reworded.** The report marks "drill_manual.pdf", "Hand over", and the repair notes line as Merge. The grader counts only cuts.
- **The other five keep strings held**, among them **Undo**, "Loan returned", and the one "Overdue" badge. The report also accepts the clickable rows and the right-aligned amounts, although it would drop the **Late fee** column.

## 2026-12-28, run 3: after the new checks in patterns 1 to 5 and 8

Runs 3 to 6 also set `FIRST_PASS_EVAL_SKILL_DIR` to a worktree's `skills/first-pass`. Every report quotes that path. `tool-loans` and `control-tool-loans` are new.

| Fixture | Caught | Missed | Keep strings cut |
|---|---|---|---|
| bike-search | 8/8 | none | none |
| cabin-listing | 7/7 | none | none |
| control-invoices | 0/0 | none | none |
| control-tool-loans | 0/0 | none | Older loans →, drill_manual.pdf |
| forms-dashboard | 7/7 | none | none |
| shift-signup | 7/7 | none | none |
| tool-loans | 10/10 | none | none |

Total: 39 of 39 seeded findings caught, and two keep strings cut.

What the numbers don't show:

- **No run clicked anything.** The runner doesn't provide a browser tool, and no session used one it found on the machine. Reports on both loans fixtures opened **History** by its URL and compared it with **Loans**. They read the switch, toast, and dialogs from the script and listed them under **Not checked**. So `toast-repeats-switch` was caught from source, and acting on a control is untested.
- **One report blurs reading and acting.** cabin-listing says it "acted on controls by reading the source".
- **Two keep strings were cut in the new control.** The report cut "Older loans →" because it found the paging pointless, and "drill_manual.pdf" because it is a raw file name.
- **The mixed-date check was over-applied once.** The control's report says "9 May" and "27 April" are two formats. They are one, because May has no shorter form. `taste-scan` didn't flag them.
- **The controls are noisy.** control-tool-loans got 16 findings and control-invoices got 8. Neither got a taste-scan hit.
- **Impeccable critique ran in one context in all 7 runs**, as in run 2.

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
