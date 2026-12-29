# Fix

Apply the person's feedback, check the result, and turn recurring feedback into new taste patterns. Load [taste.md](../taste.md) first.

## 1. Read the feedback

Go through the notes and screenshots one item at a time. For each, write one line: the screen, the element, what to change.

If an item is vague, such as "still not there" or "feels generic", don't guess one fix. Write two or three concrete hypotheses about what is wrong and render each as an option. For example: "the list is too dense", "the photos are too small to judge", "the colour has no meaning". Ask the person to point at one.

Before you start, check the restart triggers in [restart.md](restart.md). Feedback about the whole screen, or several structural notes on one screen, means restart, not patch.

## 2. Apply it

- Change only what the feedback covers. Keep everything else as it is.
- Subtract before you add. When a note says something is missing, first look for what is crowding it out.
- When you cut an element, remove the code only it used: handlers, state, styles and strings. Keep tests for behaviour that stays, and leave anything another screen uses. List unused endpoints and stored data in the report instead of deleting them.
- When a note describes a pattern, look for the same fault on sibling screens. Fix it where they share the component. Otherwise list the screens in the report and ask.
- If a note asks for a rule the brief didn't need, such as a cap, a cutoff or a new setting, check that it is what the person meant before you build it.

## 3. Check it

Run [check](check.md) in a fresh context on the changed screens only. Fix what it finds, and stop after two rounds or when the "great" checks pass.

## 4. Sort the feedback

Sort each feedback item into one of two kinds:

- **Pattern:** it would come back on another screen or another project. "The subtitle repeats the title" is a pattern.
- **One-off:** it is about this data or this bug. "The opening hours are wrong" is a one-off.

See [One-off or pattern](../taste.md#one-off-or-pattern) for more examples.

For each pattern:

1. Check whether [taste.md](../taste.md) already covers it. If it does, note which check missed it and propose a sharper check.
2. If it doesn't, propose an addition in the format at the end of taste.md: a one-line rule, why, one invented example from a different field, and a check.
3. Show all proposals together and ask the person to approve each one. Add only the ones they approve.

Never put the person's project, client or data in taste.md. Write every example in a different, invented field.

## 5. Report

Give the person screenshots of the changed screens, the one-line list of what changed, any unused endpoints or sibling screens you left alone, the check's open findings, and the taste.md proposals waiting for approval.
