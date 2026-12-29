# first-pass

`first-pass` is an agent skill for Claude Code, Codex and other coding agents. It gets the first version of a UI close to shippable before a person reviews it, so the two or three review rounds that follow are short.

Most review feedback on a first-pass UI is editorial, not visual. Does this subtitle repeat the title? Does anyone need "Processed in 101ms"? Why do the sidebar and the page use different names for the same thing? Design skills catch the visual floor. `first-pass` adds a check for copy and subtraction, and runs it before you see the screen.

## How it works

`first-pass` is one skill with six modes. It calls two other skills by name at fixed steps, instead of copying their rules:

- [Impeccable](https://github.com/pbakaus/impeccable) covers the visual floor. It brings a deterministic detector, design hooks, `critique`, `clarify`, `init`, `document`, and a flow for new surfaces.
- [ui-copy-skill](https://github.com/JohnSina86/ui-copy-skill) reviews the copy. `first-pass` uses its review-only path, which reports every violation and changes nothing.

On top of those, [`taste.md`](skills/first-pass/taste.md) lists eight failures that keep coming back, with a check for each:

1. Every element defends itself.
2. Say it once.
3. Never narrate internals.
4. Plain, human copy.
5. One name per concept, everywhere.
6. Neutral palette, colour only carries meaning.
7. Built for the field, at reference-level richness.
8. Layout hygiene.

[`taste-scan.mjs`](skills/first-pass/scripts/taste-scan.mjs) finds the text-level cases without a model: timings, method names, "synthetic data" notices, ID codes, raw code values, repeated headings, eyebrow labels, synonyms, mixed date formats, tinted pills, sparkle icons, and the same badge or **View** link on every row. Check mode runs it through [`scan.sh`](skills/first-pass/scripts/scan.sh), together with Impeccable's detector and a desktop and a phone screenshot, so these steps run the same way every time.

## Modes

| Command | What it does |
|---|---|
| `/first-pass build [what]` | Writes the brief and a "great" bar, researches references as principles, makes 2–3 directions in separate contexts, builds the chosen one through Impeccable, checks itself for 2–3 rounds, and hands you screenshots, a string table, and a list of what it cut. |
| `/first-pass check [screens]` | Read-only review of the screens that changed, in a fresh context. Runs Impeccable's critique and detector, a `clarify` review, ui-copy-skill's review, `taste-scan`, and a pass against each taste pattern. Reports findings by impact and a keep, cut or merge verdict for every visible string. |
| `/first-pass fix <notes>` | Applies your feedback, re-checks the changed screens, and sorts the feedback into patterns and one-offs. Proposes a `taste.md` addition for each new pattern. |
| `/first-pass push [screen]` | For a screen that is fine but not great. Uses the ambition prompt and shows the boldest change next to a safer one. |
| `/first-pass decide <question>` | For one hard design call. Renders 2–3 options with first-principles reasoning, and treats every invented limit as a hypothesis. |
| `/first-pass setup` | Installs or checks the dependencies, after showing you the plan. |

In Codex, type `$first-pass` instead of `/first-pass`. For any other agent, such as Gemini CLI or Antigravity, tell it to read and follow `skills/first-pass/SKILL.md` in your clone.

Two rules run through every mode:

- **References are principles, never layouts.** `build` researches the same field, adjacent fields, and one unrelated field. It writes down why each reference works and how that applies to your product. It never hands a builder a screenshot to copy.
- **Restart instead of patching** after two rounds without progress, after feedback about the whole screen, or after several structural notes on one screen. A restart is a new thread or branch from the base, with a short note on what failed, and none of the old code.

## Install

You need `git`, `bash`, and Node.js for `npx`. Clone the repo and run the installer:

```sh
git clone https://github.com/nishilfaldu/first-pass.git
cd first-pass
./install.sh
```

The installer shows a plan and asks before it changes anything. It does three things:

1. Installs Impeccable 4.13.16 with Impeccable's own installer: `npx impeccable@4.13.16 install --scope=global`. That installer adds the skill, its Claude Code agents, and its design hooks.
2. Clones ui-copy-skill at tag `v1.0.0` and checks that the tag resolves to commit `89aa189`.
3. Links `skills/first-pass` into `~/.claude/skills/` for Claude Code and `~/.agents/skills/` for Codex.

Run it again at any time. When everything is in place, it changes nothing. Other commands:

```sh
./install.sh status              # what is installed, and at which version
./install.sh install --dry-run   # show the plan only
./install.sh install --yes       # apply without the prompt
```

After installing:

- Reload your agent.
- In Codex, open `/hooks` once and approve Impeccable's hooks.
- If you use Claude on claude.ai, turn off Anthropic's `frontend-design` skill under **Settings** > **Capabilities**. It competes with Impeccable for the same requests. The installer warns you when it finds the skill.

## How taste.md grows

`taste.md` only catches the failures written in it. That is its main limit, and `fix` is how you work around it.

When you give feedback, `fix` sorts each item:

- A **pattern** would come back on another screen or project, like "the subtitle repeats the title".
- A **one-off** belongs to this data or this bug, like "the opening hours are wrong".

For each new pattern, `fix` proposes a one-line rule with an invented example and a check. It adds the pattern to your clone's `taste.md` only after you approve it. Because the skill folder is a link into your clone, the change is a normal git diff you can commit.

## The evidence

These are the sources behind the design, with their limits.

| Source | What it found | How `first-pass` uses it |
|---|---|---|
| [Vercel, design.md](https://vercel.com/blog/how-our-agents-build-on-brand-pages-with-design-md) | Writing known failures down and loading them every time gave 57% fewer known failures (39 against 91) in blind A/B tests over 200+ runs. The sample is small, and the method only catches failures already written down. | The method behind `taste.md`, Impeccable's `PRODUCT.md` and `DESIGN.md`, and the deterministic checks. |
| Impeccable | Vendor claims, plus third-party tests on single briefs. The detector is deterministic. | The visual floor, critique, clarify, and variants. |
| ui-copy-skill | Hand-run evals passed 6 of 6. It loaded on its own in only 2 or 3 of 10 cases where it should have. | `first-pass` always calls it explicitly. |
| [UICrit](https://arxiv.org/abs/2407.08850) (Duan and others, 2024) | Few-shot examples plus visual prompting made model UI critiques 55% better. Human designers still beat every model. | `check` loads [examples of good critiques](skills/first-pass/reference/critique-examples.md). |
| Public correction lists: Grant's [deslop-ui](https://github.com/gwevans/skills) and Gokhan's 40 rules, [compiled here](https://github.com/andreasviner/unslop-your-ui-skill) | What two designers say they correct most often in generated UI. Opinion, not a test. | Compared with this repo and its two dependencies. Only the gaps went into `taste.md`, each with a limit. |
| Design fixation (Jansson and Smith, 1991) | Designers shown an example copy its features, including its flaws. | References become principles, never layouts. |
| Parallel prototyping (Dow and others, 2010) | Designs developed in parallel beat one design refined, and vary more. | `build` makes 2–3 directions before it converges. |
| Anthropic's Claude Code guidance | Screenshot, compare, and iterate. Two or three rounds is normal. | The self-check loop. |

[`evals/RESULTS.md`](evals/RESULTS.md) records how `/first-pass check` did on this repo's own fixtures, misses included. Treat it as a smoke test, not a benchmark.

## Uninstall

```sh
./install.sh uninstall           # remove the first-pass links
./install.sh uninstall --all     # also remove Impeccable and ui-copy-skill
```

Both show the plan and ask first. `--all` removes Impeccable's skill folders, its agents, its hooks from `~/.claude/settings.json` and `~/.codex/hooks.json`, and `~/.impeccable`. It keeps a backup of each settings file it edits. Project files such as `.impeccable/`, `PRODUCT.md`, and `DESIGN.md` stay.

## Repository layout

| Path | What it holds |
|---|---|
| `skills/first-pass/` | The skill: `SKILL.md`, `taste.md`, the mode references, the prompts, and the scripts. |
| `evals/` | Seeded fixture screens, expected findings, and a runner. See [evals/README.md](evals/README.md). |
| `scripts/` | The repo checks that CI and the pre-push hook run. |

Run `pnpm install`, then `pnpm check` for the full gate: markdownlint, shellcheck, Biome, the skill checks, and the eval structure checks.

## Credits and license

`first-pass` is MIT licensed. See [LICENSE](LICENSE).

It installs [Impeccable](https://github.com/pbakaus/impeccable) by Paul Bakaus (Apache-2.0) and [ui-copy-skill](https://github.com/JohnSina86/ui-copy-skill) by JohnSina86 (MIT) from upstream. It doesn't vendor or modify either. The method comes from [Vercel's design.md post](https://vercel.com/blog/how-our-agents-build-on-brand-pages-with-design-md).
