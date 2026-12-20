# Restart

Agents keep building on the first thing they made. Once version 1 is in the context, every next step is an edit to it, so starting over never comes up. Make restarting the default when a trigger hits.

## Triggers

Restart when any of these is true:

- Two rounds of fixes made no progress toward the brief's "great" checks.
- The feedback is about the whole screen: "feels generic", "still not there", "this is bad".
- One screen got several structural or layout notes at once.

If an approach plateaus, change approaches. Tuning the same knobs again is not a new approach.

## How to restart

1. **Write a restart note** of ten lines or fewer:
   - The brief, unchanged, with its "great" checks.
   - What failed and why, in the person's terms.
   - What to keep: decisions the person approved, such as data, copy or a component they liked.
   - What to avoid: the specific choices that caused the failure.
2. **Start clean.** Use a new thread or subagent, and a new branch from the base commit. Carry only the restart note. Don't carry the old code, the old screenshots or the build history.
3. **Scope it to one screen or flow.** Never restart the whole app in one go. Long, unattended redesigns of a whole app drift and fail.
4. **Keep the person in the loop.** Show 2–3 directions for the restarted screen, as in [diverge.md](diverge.md), before building.

## Restart note template

```markdown
# Restart: <screen>

Brief: <one paragraph, unchanged>
Great means: <the checks>
Failed: <what didn't work, and why>
Keep: <approved decisions>
Avoid: <the choices that caused the failure>
```
