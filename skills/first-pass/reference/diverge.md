# Directions

Make 2–3 different directions before building one. Designs developed in parallel end up better and more varied than one design refined over and over (Dow and others, 2010). People also choose better when they can see the options.

## Rules

- **Each direction starts from scratch in its own context.** Use a separate subagent or thread for each. None of them sees another's work. See [Fresh contexts](../SKILL.md#fresh-contexts).
- **One key screen each.** A static comp with real content, cheap to make and cheap to throw away. Not a whole app.
- **Really different.** Each direction differs in how the screen is organised: what leads, how the work areas divide the screen, the navigation model, the density. A colour swap isn't a direction.
- **Same brief, same floor.** Every direction gets the same brief, principles and [taste.md](../taste.md).

## What each direction context gets

Write one prompt and send it to each context, with a different seed line for each:

```text
Read <skill-dir>/taste.md and follow its overrides.
Brief: <the brief from build step 1, including the "great" checks>
Principles from references: <the list from research.md, without screenshots>
Anti-references: <the list>
Your seed: <one line, different for each direction, such as "lead with the
next action", "lead with the overview", "lead with one item in depth">

Make one static comp of <the key screen> as a single HTML file at
.first-pass/directions/<letter>/index.html, with realistic content.
Use Impeccable's new-work guidance for the visual world, in Operate mode for
a product screen. Then capture it at desktop and phone sizes with
<impeccable-dir>/scripts/impeccable shot.

Return: the file path, the screenshot paths, and five lines or fewer of
first-principles reasoning. What does this direction bet on, and what does
it give up?
```

Where Impeccable's new-work flow offers its own direction round or `generate` variants, use them inside a direction. They don't replace the separate contexts.

## Show the person

Put the directions side by side: the screenshots, the bet, and what each gives up. Say which one you'd pick and why, in one line. The person picks one or mixes them. If they can't decide, ask what each one gets right, and make one more direction from those answers.
