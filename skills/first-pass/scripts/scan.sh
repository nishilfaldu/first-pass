#!/usr/bin/env bash
# The deterministic part of /first-pass check, in one command.
#
#   bash scan.sh <page-file | folder | url>...
#
# Prints where Impeccable and ui-copy-skill are installed, runs taste-scan
# and Impeccable's detector, and captures desktop and phone screenshots of
# each page file or URL. Screenshots go to .impeccable/shots/ in the current
# folder. It reads the targets and changes nothing else.
set -uo pipefail

if [ "$#" -eq 0 ]; then
  sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'
  exit 1
fi

skill_dir=$(cd "$(dirname "$0")/.." && pwd -P)

find_skill() {
  local base
  for base in "$PWD/.claude/skills" "$PWD/.agents/skills" "$PWD/.agent/skills" \
    "$HOME/.claude/skills" "$HOME/.agents/skills" "$HOME/.gemini/config/skills"; do
    if [ -f "$base/$1/SKILL.md" ]; then
      (cd "$base/$1" && pwd -P)
      return 0
    fi
  done
  return 1
}

impeccable_dir=$(find_skill impeccable || true)
uicopy_dir=$(find_skill ui-copy || true)

echo "## Dependencies"
echo
echo "- first-pass: $skill_dir"
echo "- impeccable: ${impeccable_dir:-missing. Run first-pass setup.}"
echo "- ui-copy: ${uicopy_dir:-missing. Run first-pass setup.}"

files=()
pages=()
for target in "$@"; do
  case "$target" in
  http://* | https://*) pages+=("$target") ;;
  *)
    files+=("$target")
    case "$target" in *.html | *.htm) pages+=("$target") ;; esac
    ;;
  esac
done

echo
echo "## taste-scan"
echo
if [ "${#files[@]}" -gt 0 ]; then
  node "$skill_dir/scripts/taste-scan.mjs" "${files[@]}"
else
  echo "Skipped: taste-scan reads source files, and only URLs were given."
fi

impeccable_cli="${impeccable_dir:+$impeccable_dir/scripts/impeccable}"

echo
echo "## Impeccable detect"
echo
if [ -n "$impeccable_cli" ]; then
  "$impeccable_cli" detect "$@" 2>&1
  echo "(exit $?: 0 clean, 2 findings, 1 a target couldn't be scanned)"
else
  echo "Skipped: Impeccable is missing."
fi

echo
echo "## Screenshots"
echo
if [ -z "$impeccable_cli" ]; then
  echo "Skipped: Impeccable is missing. Use another browser tool, or ask for screenshots."
elif [ "${#pages[@]}" -eq 0 ]; then
  echo "Skipped: no page file or URL given. Pass the page or the running app's URL to capture it."
else
  for page in "${pages[@]}"; do
    echo "$page:"
    "$impeccable_cli" shot "$page" 2>&1 | sed 's/^/  /'
  done
  echo
  echo "Open every screenshot above before you review the screen."
fi
