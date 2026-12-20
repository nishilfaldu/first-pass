#!/usr/bin/env bash
# Installs first-pass and the skills it calls. Shows the plan and asks first.
# Usage: ./install.sh [install | status | uninstall] [--yes] [--dry-run] [--all]
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd -P)
if [ "$#" -eq 0 ]; then set -- install; fi
exec bash "$here/skills/first-pass/scripts/setup.sh" "$@"
