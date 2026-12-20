# Setup

Installs or checks what `first-pass` needs. The script is `<skill-dir>/scripts/setup.sh`. Resolve `<skill-dir>` to its real path first, because the skill folder is usually a link into a clone of the repo.

1. Run `bash <skill-dir>/scripts/setup.sh status` and show the person the result.
2. Run `bash <skill-dir>/scripts/setup.sh install --dry-run` and show the plan. It lists what it will install, where, and at which pinned version.
3. Ask the person to approve the plan. Don't install without a yes.
4. Run `bash <skill-dir>/scripts/setup.sh install --yes`.
5. Report what changed, and the steps the script printed for the person to do, such as approving Impeccable's hook in Codex or reloading the agent.

To remove it, run `bash <skill-dir>/scripts/setup.sh uninstall --dry-run`, show the plan, and run it with `--yes` after the person approves. Add `--all` to also remove Impeccable and ui-copy-skill.

If the script warns that Anthropic's `frontend-design` skill is on, pass the warning on. It competes with Impeccable for the same requests.

After setup, mention once that `/first-pass fix` can turn the person's own review feedback into new taste.md patterns.
