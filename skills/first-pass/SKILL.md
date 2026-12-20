---
name: first-pass
description: Gets a coding agent's first version of a UI to shippable before a person reviews it. Writes the brief, researches references as principles, builds 2–3 directions, builds the chosen one through Impeccable, and runs a read-only check that cuts copy and elements that don't earn their place. Use when the user types /first-pass (build, check, fix, push, decide or setup) or asks you to read and follow this file.
argument-hint: "[build | check | fix | push | decide | setup] [target or notes]"
user-invocable: true
license: MIT
---

# first-pass

`first-pass` makes the first version of a UI feel shippable, so the person's two or three review rounds are short. Most review feedback is editorial: does each word, label, button or element earn its place for this user? This skill checks for that before anyone sees the screen.

## Files

`<skill-dir>` is the folder that holds this file. Every path below is relative to it.

| File | What it is for |
|---|---|
| [taste.md](taste.md) | The patterns every mode checks for, and the rules that override the defaults of Impeccable. Load it in every mode. |
| [reference/build.md](reference/build.md) | `build` mode. |
| [reference/research.md](reference/research.md) | Finding references and turning them into principles. |
| [reference/diverge.md](reference/diverge.md) | Making 2–3 directions in separate contexts. |
| [reference/check.md](reference/check.md) | `check` mode. |
| [reference/critique-examples.md](reference/critique-examples.md) | Examples of good findings for `check`. |
| [reference/fix.md](reference/fix.md) | `fix` mode. |
| [reference/restart.md](reference/restart.md) | When to throw the work away and start again, and how. |
| [reference/push.md](reference/push.md) | `push` mode. |
| [reference/decide.md](reference/decide.md) | `decide` mode. |
| [reference/setup.md](reference/setup.md) | `setup` mode. |
| [prompts/](prompts/) | The brief templates: discovery, detail view, first principles, ambition and when to stop. Use their wording as written. |
| [scripts/taste-scan.mjs](scripts/taste-scan.mjs) | Deterministic checks for the taste patterns that can be found in source text. |
| [scripts/scan.sh](scripts/scan.sh) | Runs the deterministic part of check: finds the dependencies, runs taste-scan and Impeccable's detector, and takes desktop and phone screenshots. |
| [scripts/setup.sh](scripts/setup.sh) | Installs, checks and removes the dependencies. |

## Modes

Read the reference for the mode, then follow it.

| Command | What it does | Reference |
|---|---|---|
| `/first-pass build [what to build]` | The first pass: brief, references, 2–3 directions, build, self-check, handoff. | [reference/build.md](reference/build.md) |
| `/first-pass check [screens or URL]` | Read-only review of changed screens. Reports findings and a string table. Never edits. | [reference/check.md](reference/check.md) |
| `/first-pass fix <notes and screenshots>` | Applies feedback, re-checks, and proposes new taste patterns. | [reference/fix.md](reference/fix.md) |
| `/first-pass push [screen]` | For a screen that is fine but not great. Uses the ambition prompt. | [reference/push.md](reference/push.md) |
| `/first-pass decide <question>` | A hard single design call: 2–3 rendered options with reasoning. | [reference/decide.md](reference/decide.md) |
| `/first-pass setup` | Installs or checks Impeccable and ui-copy-skill, and links this skill. | [reference/setup.md](reference/setup.md) |

With no mode, show this table in one short message and ask which mode to run. Don't guess.

## Dependencies

`first-pass` calls two skills by name at fixed steps. It doesn't copy their rules.

- **Impeccable** (`impeccable`): the visual floor, the detector, `critique`, `audit`, `clarify`, `init`, `document`, `shot`, and its new-work flow.
- **ui-copy-skill** (`ui-copy`): copy review. Always run it explicitly. It doesn't load reliably on its own.

How to call a skill depends on the agent:

- **Claude Code:** `/impeccable critique <target>` and `/ui-copy`.
- **Codex:** `$impeccable critique <target>` and `$ui-copy`.
- **Any other agent:** read the skill's `SKILL.md` and follow it. Find it in `~/.claude/skills/<name>/`, `~/.agents/skills/<name>/`, `~/.gemini/config/skills/<name>/`, or the project's `.claude/skills/`, `.agents/skills/` or `.agent/skills/`. For an Impeccable command, also read `reference/<command>.md` in its folder.

Impeccable's CLI is at `<impeccable-dir>/scripts/impeccable`. Run its `context` command once per session from the project root, as its own setup step says, before any Impeccable command.

If a dependency is missing, say which one in one line and suggest `/first-pass setup`. Then continue with what is left, and start the report with `DEGRADED: <dependency> missing`.

## Source of truth

When inputs conflict, the first one in this list wins:

1. What the person said in this conversation.
2. The brief and the project's `PRODUCT.md`.
3. [taste.md](taste.md), including its overrides.
4. The project's `DESIGN.md`.
5. The defaults of Impeccable and ui-copy-skill.

## Rules for every mode

- **Subtract before you add.** Before adding an element, look for one to remove.
- **References are principles, never layouts.** Never give a builder a screenshot of another product as the target. Copying a reference passes a side-by-side check and still feels wrong.
- **Real content from the first commit.** Names, numbers, photos and dates that are plausible for the field. No on-screen notice that the data is fictional.
- **Invented limits are hypotheses.** A character cap, a cutoff or a breakpoint that the brief didn't ask for needs a reason. If you can't give one, drop it or ask.
- **One screen or flow at a time.** When quality drops, shrink the scope.
- **Turn vague feedback into hypotheses.** "It feels off" becomes two or three concrete guesses, each shown as a rendered option.
- **Show, don't describe.** When text can't settle a design call, render the options side by side.
- **Know when to restart.** Check the triggers in [reference/restart.md](reference/restart.md) after every round.

## Fresh contexts

`build` makes directions in separate contexts, and `check` runs in a context that has never seen the build. Use what your agent has:

- **Claude Code:** the Agent tool, with a prompt that holds only what the step lists.
- **Codex:** spawn an agent with no forked history.
- **No subagents:** ask the person to open a new chat or thread and paste the prompt you write for it. If that isn't possible, run the step yourself, say so in the first line of the output, and don't reuse anything you wrote earlier in the step.

## Screenshots

Use `<impeccable-dir>/scripts/impeccable shot <page or url>` for desktop and phone captures. If it can't run, use any browser tool you have. If you have none, say so and ask the person for screenshots. Don't review a screen you haven't seen rendered without saying that you haven't.
