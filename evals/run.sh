#!/usr/bin/env bash
# Runs /first-pass check on each eval fixture in a fresh, headless Claude Code
# session, then grades the reports against expected.json.
#
#   evals/run.sh                 every fixture
#   evals/run.sh bike-search     one fixture
#
# Needs the claude CLI and first-pass installed (./install.sh). Each fixture is
# copied to a temporary folder without its expected.json, so the run can't
# see the answers. Edit and Write are disallowed: check mode is read-only.
# Set FIRST_PASS_EVAL_MODEL to choose a model, for example sonnet.
# Set FIRST_PASS_EVAL_SKILL_DIR to test a skill folder that isn't the installed
# one, for example skills/first-pass in a git worktree.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd -P)
out="$root/evals/out"
mkdir -p "$out"

if [ "$#" -gt 0 ]; then
  fixtures=("$@")
else
  fixtures=()
  for dir in "$root"/evals/fixtures/*/; do fixtures+=("$(basename "$dir")"); done
fi

model_args=()
if [ -n "${FIRST_PASS_EVAL_MODEL:-}" ]; then model_args=(--model "$FIRST_PASS_EVAL_MODEL"); fi

invoke="/first-pass check index.html"
if [ -n "${FIRST_PASS_EVAL_SKILL_DIR:-}" ]; then
  skill_dir=$(cd "$FIRST_PASS_EVAL_SKILL_DIR" && pwd -P)
  [ -f "$skill_dir/SKILL.md" ] || {
    echo "No SKILL.md in $skill_dir" >&2
    exit 1
  }
  invoke="Read $skill_dir/SKILL.md and follow its check mode on index.html. Use only that folder for first-pass: run its scripts/scan.sh from the current folder, and don't load an installed first-pass skill. Quote the \"first-pass:\" path that scan.sh prints in the first line of the report."
fi

pids=()
for name in "${fixtures[@]}"; do
  src="$root/evals/fixtures/$name"
  [ -f "$src/index.html" ] || {
    echo "No fixture named $name" >&2
    exit 1
  }
  work=$(mktemp -d "${TMPDIR:-/tmp}/first-pass-eval-$name.XXXXXX")
  cp "$src/index.html" "$work/index.html"
  mkdir -p "$work/.first-pass"
  cp "$src/brief.md" "$work/.first-pass/brief.md"
  prompt="$invoke

Run every step of the check, including the scan, the screenshots, Impeccable and ui-copy-skill. Where you would ask a question, make a reasonable assumption and note it. The brief is in .first-pass/brief.md. The screen is the static file index.html. Write the full report as your final answer."
  echo "Running $name in $work"
  (
    cd "$work" &&
      claude -p "$prompt" \
        --allowedTools "Read Glob Grep Bash Skill Agent" \
        --disallowedTools "Edit Write NotebookEdit" \
        ${model_args[@]+"${model_args[@]}"} >"$out/$name.md" 2>"$out/$name.err" || echo "$name: claude exited with $?" >>"$out/$name.err"
  ) &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done

node "$root/evals/grade.mjs" "$out" "${fixtures[@]}"
