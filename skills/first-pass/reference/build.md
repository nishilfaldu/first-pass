# Build

The first pass, done before the person sees anything. Load [taste.md](../taste.md) first. Work on one screen or flow at a time.

## 1. Brief

Write a short brief: who it is for, what they are trying to do, and the feeling the screen should create.

1. Pick the brief template that fits:
   - [Discovery](../prompts/discovery.md) for a flow where people don't yet know what they want.
   - [Detail view](../prompts/detail-view.md) for an item or result page.
   - [Ambition](../prompts/ambition.md) when the person says it is fine but not great. Switch to [push](push.md).
2. Fill in the template from the request and the project. Keep its wording.
3. Define "great" with [When to stop](../prompts/when-to-stop.md): what great looks like for this person, and how you'd prove it on cases you haven't tuned for. Write two to four checks someone could run on the finished screen. For example: "A first-time visitor finds the price and the next available date in under five seconds."
4. Ask at most two questions, and only if the request and the project don't answer them. Good questions are about the user and the feeling. Don't ask about colours or fonts.
5. Name the source of truth. If the person gave a spec, a mockup and a checklist, say which one wins a conflict.

Save the brief as `.first-pass/brief.md` in the project, so `check` and any restart can read it without the build history.

## 2. References

Follow [research.md](research.md). Show the person the short list, one line per reference, so they can veto any in a sentence. Don't wait for an answer unless the person asked to approve references. Carry on and adjust if they object.

## 3. Directions

Follow [diverge.md](diverge.md). Make 2–3 different directions for the key screen, each in its own context. Show them side by side with their reasoning, and let the person pick one or mix them.

Skip this step for a small change inside an existing screen. Impeccable's own rule applies: a local addition inherits its surface.

## 4. Build

1. Run Impeccable's setup: its `context` command from the project root.
2. If `PRODUCT.md` is missing, run `/impeccable init`. Feed it the brief so it asks only what the brief doesn't answer.
3. For a new surface, follow Impeccable's new-work flow with the chosen direction as the input. Apply the [overrides in taste.md](../taste.md#overrides): Operate mode for product screens, neutral chrome, no "synthetic" labels, and no reference screenshot as the target.
4. Keep Impeccable's hooks on. Fix what its detector reports before calling a round done.
5. Use realistic seed data from the first commit. Write the names, numbers, dates and photos someone in this field would recognise.
6. When the visual system settles, run `/impeccable document` to write or update `DESIGN.md`.

## 5. Check yourself, 2–3 rounds

Each round:

1. Run [check](check.md) in a fresh context on the screens that changed. Give that context only the brief, [taste.md](../taste.md), and the screens or running app. Never give it the build history.
2. Fix the findings, highest impact first. After a cut, remove the code only that element used, as [fix](fix.md#2-apply-it) describes.
3. Check the restart triggers in [restart.md](restart.md). If one hits, restart instead of patching.

Stop when the screen meets every "great" check from step 1, or after three rounds. Better than the last round isn't the bar.

## 6. Hand off

Give the person:

- Screenshots at desktop and phone sizes, for each changed screen.
- The string table from the last check: every visible string with keep, cut or merge.
- A list of what you cut and why, one line each.
- What still misses the "great" bar, and why. Don't hide a miss.
- Any fictional content that needs replacing with real material.

Keep the message short. The screenshots do most of the work.
