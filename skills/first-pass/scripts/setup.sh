#!/usr/bin/env bash
# Installs, checks and removes first-pass and the skills it calls.
#
#   setup.sh status
#   setup.sh install   [--yes] [--dry-run] [--providers=claude,codex] [--no-hooks]
#   setup.sh uninstall [--yes] [--dry-run] [--all]
#
# Every action is shown as a plan first. Nothing changes without --yes or a
# "y" at the prompt. Running install twice changes nothing the second time.
set -euo pipefail

# Pinned dependencies. Update these together with the README.
IMPECCABLE_VERSION="4.13.16"
UICOPY_REPO="https://github.com/JohnSina86/ui-copy-skill.git"
UICOPY_TAG="v1.0.0"
UICOPY_SHA="89aa189a9b3b590a2d53f3ad20e8c5eefe4c9f90"

CLAUDE_SKILLS="$HOME/.claude/skills"
AGENTS_SKILLS="$HOME/.agents/skills"
CLAUDE_AGENTS="$HOME/.claude/agents"
CLAUDE_SETTINGS="$HOME/.claude/settings.json"
CODEX_HOOKS="$HOME/.codex/hooks.json"
IMPECCABLE_HOME="$HOME/.impeccable"
HOOK_MARK="skills/impeccable/scripts/impeccable"

script_dir=$(cd "$(dirname "$0")" && pwd -P)
SKILL_DIR=$(cd "$script_dir/.." && pwd -P)

command_name=""
assume_yes=0
dry_run=0
remove_all=0
hooks_flag=""
providers=""

usage() {
  sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'
}

for arg in "$@"; do
  case "$arg" in
  install | status | uninstall) command_name="$arg" ;;
  --yes | -y) assume_yes=1 ;;
  --dry-run) dry_run=1 ;;
  --all) remove_all=1 ;;
  --no-hooks) hooks_flag="--no-hooks" ;;
  --providers=*) providers="${arg#--providers=}" ;;
  -h | --help)
    usage
    exit 0
    ;;
  *)
    echo "Unknown argument: $arg" >&2
    usage >&2
    exit 1
    ;;
  esac
done
command_name="${command_name:-status}"

# --- Detection -------------------------------------------------------------

detect_providers() {
  local found=""
  if command -v claude >/dev/null 2>&1 || [ -d "$HOME/.claude" ]; then
    found="claude"
  fi
  if command -v codex >/dev/null 2>&1 || [ -d "$HOME/.codex" ]; then
    found="${found:+$found,}codex"
  fi
  echo "$found"
}

has_provider() {
  case ",$providers," in *",$1,"*) return 0 ;; *) return 1 ;; esac
}

skills_dir_for() {
  if [ "$1" = "claude" ]; then echo "$CLAUDE_SKILLS"; else echo "$AGENTS_SKILLS"; fi
}

impeccable_version_in() {
  local file="$1/impeccable/SKILL.md"
  if [ -f "$file" ]; then
    # Claude Code builds keep version at the top level, Codex builds under metadata.
    sed -n 's/^[[:space:]]*version:[[:space:]]*//p' "$file" | head -n 1 | tr -d '"'
  fi
}

uicopy_dir() {
  if has_provider claude; then echo "$CLAUDE_SKILLS/ui-copy"; else echo "$AGENTS_SKILLS/ui-copy"; fi
}

uicopy_sha_in() {
  if [ -d "$1/.git" ] || [ -f "$1/.git" ]; then
    git -C "$1" rev-parse HEAD 2>/dev/null || true
  fi
}

is_upstream_uicopy() {
  local url
  url=$(git -C "$1" remote get-url origin 2>/dev/null || true)
  case "$url" in *JohnSina86/ui-copy-skill*) return 0 ;; *) return 1 ;; esac
}

link_target() {
  if [ -L "$1" ]; then
    (cd "$(dirname "$1")" && cd "$(readlink "$1")" 2>/dev/null && pwd -P) || readlink "$1"
  fi
}

hooks_present() {
  [ -f "$1" ] && grep -q "$HOOK_MARK" "$1"
}

find_frontend_design() {
  # Active copies only: trash, staging folders and marketplace listings don't load.
  local root
  for root in "$HOME/.claude/skills" "$AGENTS_SKILLS" "$HOME/.claude/plugins/synced"; do
    [ -d "$root" ] || continue
    find "$root" -maxdepth 4 \( -name .trash -o -name .staging \) -prune -o \
      -type d -name 'frontend-design*' -print 2>/dev/null
  done
  local installed="$HOME/.claude/plugins/installed_plugins.json"
  if [ -f "$installed" ] && grep -q '"frontend-design@' "$installed"; then
    echo "the frontend-design plugin (in $installed)"
  fi
}

# --- Plan ------------------------------------------------------------------

plan=()
notes=()

add_step() { plan+=("$1"); }
add_note() { notes+=("$1"); }

print_list() {
  local title="$1"
  shift
  [ "$#" -gt 0 ] || return 0
  echo "$title"
  local item
  for item in "$@"; do echo "  - $item"; done
}

warn_frontend_design() {
  local hits
  hits=$(find_frontend_design || true)
  [ -n "$hits" ] || return 0
  add_note "Anthropic's frontend-design skill is on. It competes with Impeccable for the same requests. Found at: $(echo "$hits" | tr '\n' ' ')"
  add_note "Turn it off where it comes from: in claude.ai under Settings > Capabilities > Skills if it syncs from there, or with /plugin in Claude Code if it came from a plugin. Deleting a synced copy doesn't help: it syncs back."
}

# --- status ----------------------------------------------------------------

run_status() {
  providers="${providers:-$(detect_providers)}"
  echo "first-pass at $SKILL_DIR"
  echo "Agents found: ${providers:-none}"
  echo
  local p dir ver target sha
  for p in claude codex; do
    has_provider "$p" || continue
    dir=$(skills_dir_for "$p")
    ver=$(impeccable_version_in "$dir")
    echo "[$p] skills in $dir"
    if [ -z "$ver" ]; then
      echo "  impeccable   missing"
    elif [ "$ver" = "$IMPECCABLE_VERSION" ]; then
      echo "  impeccable   $ver (pinned)"
    else
      echo "  impeccable   $ver (pinned is $IMPECCABLE_VERSION)"
    fi
    sha=$(uicopy_sha_in "$dir/ui-copy")
    if [ ! -e "$dir/ui-copy" ]; then
      echo "  ui-copy      missing"
    elif [ "$sha" = "$UICOPY_SHA" ]; then
      echo "  ui-copy      $UICOPY_TAG ($sha)"
    else
      echo "  ui-copy      present, commit ${sha:-unknown} (pinned is $UICOPY_SHA)"
    fi
    target=$(link_target "$dir/first-pass")
    if [ "$target" = "$SKILL_DIR" ]; then
      echo "  first-pass   linked"
    elif [ -e "$dir/first-pass" ]; then
      echo "  first-pass   present, but not linked to this copy"
    else
      echo "  first-pass   missing"
    fi
  done
  if has_provider claude; then
    local agents
    agents=0
    if [ -d "$CLAUDE_AGENTS" ]; then
      agents=$(find "$CLAUDE_AGENTS" -maxdepth 1 -name 'impeccable-*.md' | wc -l | tr -d ' ')
    fi
    echo "[claude] impeccable agents: $agents"
    if hooks_present "$CLAUDE_SETTINGS"; then echo "[claude] impeccable hooks: on"; else echo "[claude] impeccable hooks: off"; fi
  fi
  if has_provider codex; then
    if hooks_present "$CODEX_HOOKS"; then echo "[codex] impeccable hooks: on (approve them once with /hooks in Codex)"; else echo "[codex] impeccable hooks: off"; fi
  fi
  warn_frontend_design
  if [ "${#notes[@]}" -gt 0 ]; then
    echo
    print_list "Notes:" "${notes[@]}"
  fi
}

# --- install ---------------------------------------------------------------

impeccable_providers_needed=""
impeccable_force=""
uicopy_action=""
link_actions=()

plan_install() {
  providers="${providers:-$(detect_providers)}"
  if [ -z "$providers" ]; then
    echo "No supported agent found. Install Claude Code or Codex, or pass --providers=claude,codex." >&2
    exit 1
  fi

  local p dir ver
  for p in claude codex; do
    has_provider "$p" || continue
    dir=$(skills_dir_for "$p")
    ver=$(impeccable_version_in "$dir")
    if [ "$ver" != "$IMPECCABLE_VERSION" ]; then
      impeccable_providers_needed="${impeccable_providers_needed:+$impeccable_providers_needed,}$p"
      [ -n "$ver" ] && impeccable_force="--force"
    elif [ -z "$hooks_flag" ] && [ "$p" = "claude" ] && ! hooks_present "$CLAUDE_SETTINGS"; then
      impeccable_providers_needed="${impeccable_providers_needed:+$impeccable_providers_needed,}$p"
      impeccable_force="--force"
    fi
  done
  if [ -n "$impeccable_providers_needed" ]; then
    local cmd="npx -y impeccable@$IMPECCABLE_VERSION install --providers=$impeccable_providers_needed --scope=global --yes"
    cmd="$cmd${impeccable_force:+ $impeccable_force}${hooks_flag:+ $hooks_flag}"
    add_step "Impeccable $IMPECCABLE_VERSION for $impeccable_providers_needed, with its own installer: $cmd. It writes the skill, its Claude Code agents and, unless you pass --no-hooks, its design hooks."
  fi

  local main sha
  main=$(uicopy_dir)
  sha=$(uicopy_sha_in "$main")
  if [ ! -e "$main" ]; then
    uicopy_action="clone"
    add_step "ui-copy-skill $UICOPY_TAG ($UICOPY_SHA) into $main: git clone --branch $UICOPY_TAG $UICOPY_REPO"
  elif [ "$sha" != "$UICOPY_SHA" ]; then
    if [ -n "$sha" ] && is_upstream_uicopy "$main"; then
      uicopy_action="checkout"
      add_step "Move the ui-copy-skill clone at $main to $UICOPY_TAG ($UICOPY_SHA)"
    else
      add_note "$main exists but isn't a clone of ui-copy-skill. Left as it is."
    fi
  fi

  for p in claude codex; do
    has_provider "$p" || continue
    dir=$(skills_dir_for "$p")
    if [ "$dir/ui-copy" != "$main" ] && [ ! -e "$dir/ui-copy" ]; then
      link_actions+=("$main|$dir/ui-copy")
      add_step "Link $dir/ui-copy to $main"
    fi
    local target
    target=$(link_target "$dir/first-pass")
    if [ "$target" = "$SKILL_DIR" ]; then
      :
    elif [ -L "$dir/first-pass" ]; then
      link_actions+=("$SKILL_DIR|$dir/first-pass")
      add_step "Repoint the link $dir/first-pass from $target to $SKILL_DIR"
    elif [ -e "$dir/first-pass" ]; then
      add_note "$dir/first-pass exists and isn't a link. Left as it is. Remove it and run setup again to link this copy."
    else
      link_actions+=("$SKILL_DIR|$dir/first-pass")
      add_step "Link $dir/first-pass to $SKILL_DIR"
    fi
  done

  warn_frontend_design
  add_note "Gemini CLI, Antigravity and other agents: tell the agent to read and follow $SKILL_DIR/SKILL.md."
}

apply_install() {
  if [ -n "$impeccable_providers_needed" ]; then
    if ! command -v npx >/dev/null 2>&1; then
      echo "Impeccable's installer needs Node.js (npx). Install Node.js and run setup again." >&2
      exit 1
    fi
    local args=(-y "impeccable@$IMPECCABLE_VERSION" install "--providers=$impeccable_providers_needed" --scope=global --yes)
    [ -n "$impeccable_force" ] && args+=("$impeccable_force")
    [ -n "$hooks_flag" ] && args+=("$hooks_flag")
    npx "${args[@]}"
  fi

  local main
  main=$(uicopy_dir)
  if [ "$uicopy_action" = "clone" ]; then
    mkdir -p "$(dirname "$main")"
    git clone -q --branch "$UICOPY_TAG" --depth 1 "$UICOPY_REPO" "$main" 2>/dev/null
  elif [ "$uicopy_action" = "checkout" ]; then
    git -C "$main" fetch -q --tags origin
    git -C "$main" -c advice.detachedHead=false checkout -q "$UICOPY_TAG"
  fi
  if [ -n "$uicopy_action" ]; then
    local got
    got=$(git -C "$main" rev-parse HEAD)
    if [ "$got" != "$UICOPY_SHA" ]; then
      echo "ui-copy-skill $UICOPY_TAG resolved to $got, not the pinned $UICOPY_SHA. Stopping. Check the upstream tag before trusting it." >&2
      exit 1
    fi
  fi

  local pair from to
  for pair in ${link_actions[@]+"${link_actions[@]}"}; do
    from="${pair%%|*}"
    to="${pair#*|}"
    mkdir -p "$(dirname "$to")"
    ln -sfn "$from" "$to"
  done
}

# --- uninstall -------------------------------------------------------------

remove_paths=()
applied=0

plan_uninstall() {
  providers="${providers:-claude,codex}"
  local p dir target
  for p in claude codex; do
    dir=$(skills_dir_for "$p")
    target=$(link_target "$dir/first-pass")
    if [ -n "$target" ] && [ "$target" = "$SKILL_DIR" ]; then
      remove_paths+=("$dir/first-pass")
      add_step "Remove the link $dir/first-pass"
    fi
  done
  [ "$remove_all" -eq 1 ] || return 0

  for p in claude codex; do
    dir=$(skills_dir_for "$p")
    if [ -L "$dir/ui-copy" ]; then
      remove_paths+=("$dir/ui-copy")
      add_step "Remove the link $dir/ui-copy"
    elif [ -d "$dir/ui-copy" ] && is_upstream_uicopy "$dir/ui-copy"; then
      remove_paths+=("$dir/ui-copy")
      add_step "Remove ui-copy-skill at $dir/ui-copy"
    fi
    if [ -d "$dir/impeccable" ]; then
      remove_paths+=("$dir/impeccable")
      add_step "Remove Impeccable at $dir/impeccable"
    fi
  done
  local f
  for f in "$CLAUDE_AGENTS"/impeccable-*.md; do
    [ -e "$f" ] || continue
    remove_paths+=("$f")
    add_step "Remove the agent $f"
  done
  for f in "$CLAUDE_SETTINGS" "$CODEX_HOOKS"; do
    if hooks_present "$f"; then
      add_step "Remove Impeccable's hooks from $f (a backup is kept next to it)"
    fi
  done
  if [ -d "$IMPECCABLE_HOME" ]; then
    remove_paths+=("$IMPECCABLE_HOME")
    add_step "Remove Impeccable's state and engine cache at $IMPECCABLE_HOME"
  fi
  add_note "Project folders such as .impeccable/, PRODUCT.md and DESIGN.md are left alone."
}

strip_hooks() {
  local file="$1"
  hooks_present "$file" || return 0
  cp "$file" "$file.first-pass-backup-$(date +%Y%m%d%H%M%S)"
  node - "$file" "$HOOK_MARK" <<'NODE'
const fs = require("node:fs");
const [file, mark] = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync(file, "utf8"));
const hooks = data.hooks || {};
for (const event of Object.keys(hooks)) {
  hooks[event] = hooks[event].filter(
    (group) => !(group.hooks || []).some((h) => String(h.command || "").includes(mark)),
  );
  if (hooks[event].length === 0) delete hooks[event];
}
if (data.hooks && Object.keys(data.hooks).length === 0) delete data.hooks;
if (typeof data.description === "string" && data.description.startsWith("Impeccable design detector")) {
  delete data.description;
}
fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
NODE
}

apply_uninstall() {
  local path
  for path in ${remove_paths[@]+"${remove_paths[@]}"}; do
    rm -rf "$path"
  done
  if [ "$remove_all" -eq 1 ]; then
    strip_hooks "$CLAUDE_SETTINGS"
    strip_hooks "$CODEX_HOOKS"
  fi
}

# --- main ------------------------------------------------------------------

confirm_and_apply() {
  local apply_fn="$1"
  if [ "${#plan[@]}" -eq 0 ]; then
    echo "Nothing to do. Everything is already in place."
  else
    print_list "Plan:" "${plan[@]}"
  fi
  if [ "${#notes[@]}" -gt 0 ]; then
    echo
    print_list "Notes:" "${notes[@]}"
  fi
  [ "${#plan[@]}" -gt 0 ] || return 0
  if [ "$dry_run" -eq 1 ]; then
    echo
    echo "Dry run. Nothing changed."
    return 0
  fi
  if [ "$assume_yes" -ne 1 ]; then
    if [ -t 0 ]; then
      printf "\nApply this plan? [y/N] "
      local answer
      read -r answer
      case "$answer" in y | Y | yes) ;; *)
        echo "Nothing changed."
        return 0
        ;;
      esac
    else
      echo
      echo "Nothing changed. Run again with --yes to apply."
      return 0
    fi
  fi
  "$apply_fn"
  applied=1
  echo
  echo "Done."
}

case "$command_name" in
status) run_status ;;
install)
  plan_install
  confirm_and_apply apply_install
  if [ "$applied" -eq 1 ]; then
    echo "Reload your agent so it sees the new skills. In Codex, approve Impeccable's hooks once with /hooks."
    echo "Later, /first-pass fix can turn your own review feedback into new taste.md patterns."
  fi
  ;;
uninstall)
  plan_uninstall
  confirm_and_apply apply_uninstall
  ;;
esac
