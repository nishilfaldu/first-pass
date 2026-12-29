# Check

A read-only review of the screens that changed. It finds what a careful reviewer would send back, before the person sees the screen. **Never edit project files in this mode.** Report only.

## Inputs

Run in a fresh context that has never seen the build. It gets only:

- The brief: `.first-pass/brief.md`, or the brief the caller passes. If there is none, write a three-line brief from the screen and the project's `PRODUCT.md`, and mark it **assumed**.
- [taste.md](../taste.md) and [critique-examples.md](critique-examples.md).
- The screens: files, a running app URL, or screenshots.

If you can see the build history in this context, say so in the first line of the report. The review is weaker for it.

## Scope

Check only the screens that changed, unless the caller names others. Use `git status` and `git diff --name-only` to find changed UI files when no target is given.

## Steps

Run every step, in order, in every kind of run: interactive, headless, `claude -p`, or another agent. A run with no way to ask questions still runs every step. Where there is no **Skill** tool, reading the dependency's `SKILL.md` or reference file and following it counts as calling it. A step is skipped only when its command fails. Then record the command and its error in the **Steps run** table and go on.

1. **Run the scan.** Run `bash <skill-dir>/scripts/scan.sh <page files, folder or URL>`. Pass the running app's URL when there is one, and the source files too. It prints where Impeccable and ui-copy-skill are installed, the taste-scan and Impeccable detector findings, and the paths of a desktop and a phone screenshot of each page. If it reports a dependency as missing, start the report with `DEGRADED: <dependency> missing`.
2. **Look at it.** Open every screenshot the scan wrote, with your image or file-reading tool. Walk the real states: empty, loading, error, long content and success. Capture more with `<impeccable-dir>/scripts/impeccable shot <url>` when a state needs a URL or a click to reach. If a state can't be reached, list it under **Not checked**. When the screen has siblings, such as other tabs or lists in the same section, capture one at the same size and compare names, formats, content width, header and row style. Compare the sibling, don't review it. Then act on what a still image hides: a switch, a save, a row, a dialog, a tab. Do that only on a local or test copy, never where it changes real data or sends something. With no browser tool, list these under **Not checked** too. Treat each scan hit as a candidate, and confirm it on the screenshot before you report it.
3. **Impeccable critique.** Run `/impeccable critique <target>` (`$impeccable` in Codex). With no **Skill** tool, read `<impeccable-dir>/reference/critique.md` and follow it. It may fall back to a single context in a read-only run. That is fine. Running it in one context still counts.
4. **Impeccable clarify, as a review.** Read `<impeccable-dir>/reference/clarify.md` and run its "Audit the language" list over every string. Don't apply its rewrites.
5. **ui-copy-skill, review only.** Run `/ui-copy` (`$ui-copy` in Codex, or read its `SKILL.md`) and say: "Review only. Treat every string as preserved copy. Follow your workflow to step 2 and stop: report every violation with its proposed correction and apply nothing." Include its placeholder detector sweep and its count ("N tells in M strings").
6. **String inventory.** List every visible string on every screen in scope, including button labels, placeholders, alt text, empty states and the page title. For each, ask:
   1. Does the UI already say this?
   2. Does it describe internals?
   3. Would the person act differently without it?

   Mark each string keep, cut or merge. Cut when the answer to 1 or 2 is yes, or to 3 is no.
7. **Taste pass.** Go through each pattern in [taste.md](../taste.md), one at a time, and run its check. Write findings in the style of [critique-examples.md](critique-examples.md): where, what, which pattern, the fix.
8. **The from-scratch question.** Ask: "If we built this screen from scratch today, would we build this?" Measure against the brief's "great" checks, not against the last version. Better than before isn't done.
9. **Restart triggers.** Check [restart.md](restart.md). If a trigger hits, say so at the top of the report.

## Report

Merge duplicate findings from different steps into one row, and name every source that found it. Order by impact: what most changes whether the person can do the task and trusts the screen comes first.

```markdown
# Check: <screens>

Method: <fresh context or not> · <screenshots at which sizes>

## Steps run

| Step | Result |
|---|---|
| 1 Scan | ran: N taste-scan, M detector findings, 2 screenshots |
| 2 Look | ran: opened 1440x900 and 390x844, compared with <sibling or none>, acted on <controls or none> |
| 3 Impeccable critique | ran |
| 4 Impeccable clarify | ran |
| 5 ui-copy review | ran: N tells in M strings |
| 6 String inventory | ran: N strings |
| 7 Taste pass | ran |
| 8 From scratch | ran |
| 9 Restart triggers | ran: none hit |

<A step that failed: "failed: `<command>`: <error>". Never "skipped".>

## Verdict

<Does it meet each "great" check? One line each.>
<From scratch: would we build this? One or two lines.>
<Restart trigger, if any.>

## Findings

| # | Where | What is wrong | Pattern | Fix | Found by |
|---|---|---|---|---|---|
| 1 | Results header | "Processed in 101ms" narrates internals | 3 | Remove the line | taste-scan, string inventory |

## String table

| Screen | Location | String | Verdict | Question or rule | After |
|---|---|---|---|---|---|
| Search | Header subtitle | "Search all of your listings" | Cut | 1: the title says it | — |

## Not checked

<States, sizes or steps that didn't run, and why.>
```

A finding names a place and a fix. "Improve the hierarchy" isn't a finding. "The summary panel has the same border weight as the main list, so neither leads. Drop its border" is.
