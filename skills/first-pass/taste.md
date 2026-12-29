# Taste

This file lists the failures that keep coming back in first-pass UIs, and how to catch each one. Every mode of `first-pass` loads it. The method comes from Vercel's design.md work: write each known failure down, load it every time, and check for it. It catches only what is written here, so the file grows through `/first-pass fix` (see [How this file grows](#how-this-file-grows)).

The patterns are about judgment, not polish. Impeccable covers the visual floor. This file asks one question of every word and element on a screen: does it earn its place for this person?

Each pattern has a rule, why it matters, invented before and after examples, and a check. The examples show the shape of the failure. They are not the whole list. Some checks are deterministic: `scripts/taste-scan.mjs` flags them in source files. The rest need a person or a model looking at the rendered screen.

## Overrides

These rules win over the defaults of the skills that `first-pass` calls.

- **No on-screen labels for fictional data.** Impeccable's new-work guidance says to label demonstration data "synthetic". Don't. Fictional data gets no on-screen notice. Where a legal notice is really needed, use one quiet footer line. Keep the list of what to replace with real material in the handoff, not on the screen. This covers seed content inside the product. It doesn't cover claims about the product, such as customer counts, ratings, testimonials, uptime or speed. A claim needs evidence from the brief or the product. Flag an existing claim that has none, and never write a new one.
- **Some errors stay vague on purpose.** Impeccable's `clarify` and ui-copy-skill ask every error to say what failed. Don't let an error reveal whether an account exists, which credential was wrong, or what a fraud check saw. Still give the way out: "Email and password don't match. Try again or reset your password." Validation and outages stay specific, on a sign-in screen too: "Email needs an @" gives nothing away.
- **Neutral chrome on working screens.** Impeccable's Operate mode allows a coloured shell, such as a coloured rail or a tinted ground. Here, chrome stays neutral (pattern 6). The project's own world comes from type, density, imagery, domain-native visuals and one signature move.
- **Operate, not Persuade, for product screens.** Use Impeccable's Operate mode for any screen where someone does a task. Persuade is for landing and marketing pages only.
- **Keep the eyebrow ban.** Impeccable bans kickers and eyebrow labels above headings. That matches this file. Keep it.
- **References are principles.** Impeccable can anchor comps on a reference image. Never use a screenshot of another product as the target. Use the principles from [reference/research.md](reference/research.md).

## 1. Every element defends itself

**Rule:** Every button, label, line of text and visual element has a reason you can say out loud. If you can't defend it, cut it.

**Why:** First versions pile up small additions: a tagline, a status line, a badge, a helpful hint. Each one looks harmless. Together they bury the thing the person came to do. Less text is nice.

Cut these on sight:

- Labels and taglines that repeat what the layout already says.
- Status commentary, such as "Watching for changes…" or "Click a photo to enlarge".
- Explanations of what the UI already shows.
- Decorative badges and score labels with no decision attached.
- Badges for the normal state. If most rows say "On time", mark only the late one.
- Number tiles, counts, timestamps and share bars nobody acts on.
- Sections that can't apply to this person, such as "Deposits: not applicable".
- Arrows on buttons and links that stay in the product, such as "Reserve a table →".
- Features nobody asked for.
- Controls with one sensible value. If best-first is always right, remove the sort dropdown.

Keep these, because they change what someone does next:

- A status people compare or filter by. Plain text is often enough.
- An empty section the person can fill, or one that shows what a feature would give them. Include its action.
- An arrow that shows direction or destination: "Next →" in a sequence, or ↗ on a link that leaves the product.
- Text that carries a requirement, a consequence, a unit or a way to recover. Technical products need more of it.

**Before → after:**

- A recipe page shows "Tap any step to mark it done" above a checklist with visible checkboxes. → Remove the line. The checkboxes say it.
- A volunteer-shift list has a sort menu with "Soonest first", "Latest first" and "Alphabetical". Everyone wants soonest first. → Remove the menu and sort by date.
- A route log card shows "Top pick ✦ 94 match score". Nothing on the screen uses the score. → Remove the badge.
- A parcel list shows a "Delivered" badge on 11 of its 12 rows. → Remove those, and mark only the parcel held at customs.

**Check:**

- For each element, write one line: what would the person do differently without it? No answer means cut.
- `taste-scan` flags status narration ("Watching…", "Click the…"), instruction lines that start with a verb aimed at the UI, the same badge on most rows, and arrows at the end of button and link labels.
- Count the controls on the screen. For each, ask whether it has more than one value someone would really choose.

## 2. Say it once

**Rule:** Title, subtitle, body, helper text, placeholder and search label never repeat each other.

**Why:** Repetition makes a screen feel padded and makes people read the same idea twice. It is also the most common way a first version gets wordy without anyone noticing.

**Before → after:**

- Title "Invoices" with subtitle "View and manage all of your invoices". → Keep "Invoices". Drop the subtitle.
- A "Search listings" label above a search box whose placeholder reads "Search listings…". → Keep the placeholder, or drop it if the box is obviously search.
- A hint "Name must be 1–40 characters" under a field that already shows a clear error when the name is too long. → Drop the hint.
- A form title repeated at the top of every question card. → Show it once in the header.
- "Published version 1" on a page that is obviously published and has only one version. → Drop it, or show "Published" if the state can really vary.
- A "Reminders turned on" toast right after someone flips the **Reminders** switch. → No toast. The switch says it. Keep a toast for a failure, an **Undo**, or a result that isn't on the screen, such as an export sent by email.

**Check:**

- Read each heading with the text right under it. If the second adds no new fact, cut it.
- `taste-scan` flags a heading and the text after it when they share most of their words, strings repeated three or more times, and character-count hints.
- ui-copy-skill's placeholder detector catches headings that only name their slot.
- Flip a switch and save a form. Does a message repeat a change the person can already see? `taste-scan` can't see this.

## 3. Never narrate internals

**Rule:** The screen talks about the person's task, not about how the system works.

**Why:** Internals mean nothing to the person and make the product feel like a demo. They also leak through by accident: a debug string, a timing log, a storage note.

Never show these:

- Timings, such as "Processed in 101ms".
- Model, method or algorithm names, such as "semantic search", "LLM", "hybrid engine" or "8-point calibration engine".
- Storage details, such as "Saved in this browser".
- Data provenance, such as "Synthetic demo submissions only".
- IDs and reference codes the person can't use for anything.
- Raw values from the code, such as `PENDING_REVIEW` or `in_progress`. Keep one only where the person works with it, such as a variable name in developer settings, and set it in code font.
- Debug dumps, such as "Partial match ($400–$650, 54–56 cm, ≤10 mi)".

Counts must not imply the wrong thing. "42 of 318 matches" above a list of 42 rows suggests 276 rows are hidden. If 318 is the size of the catalogue, say "42 bikes match" or nothing.

**Before → after:**

- "Found 12 results in 0.08s using semantic search" → "12 results". Or show the results with no count.
- "Your draft is stored locally (localStorage)" → Save the draft. Say nothing until there is a failure to report.
- "Ticket REF-8F2A-77C1 created" on a screen with no support flow → "Request sent".

**Check:**

- `taste-scan` flags timings, internal vocabulary, provenance notices, ID-shaped strings, raw code values, parenthesised dumps and "X of Y" counts.
- For each count, check what the number counts and whether the screen shows that many things.

## 4. Plain, human copy

**Rule:** Write like you are showing a friend what you built. No slogans, no AI voice, no cute labels.

**Why:** Slogan copy fits any product and tells the person nothing. Cute labels make people decode the interface before they can use it.

**Before → after:**

- "Your cozy escape, curated by feeling" as a cabin listing heading → "Two-bedroom cabin, 10 minutes from the lake".
- A nav item "Journey studio" for a clinic's appointment steps → "Appointment steps".
- "Bullseye!" as the result label of a perfect score → "Perfect score".
- A demo caption "Engine now resolves 98% of edge cases" → "I wanted the volunteer to see their next shift without scrolling".
- A sparkle icon on "Summarise visit notes". → The label alone, or an icon for the action. If people need to know a machine wrote something, say so in words.

Captions and walkthrough text say what the person was thinking. They are not product claims or progress logs.

**Check:**

- Run ui-copy-skill's review-only pass: the ban list, the specificity test and the placeholder detector.
- `taste-scan` flags common slogan words ("curated", "seamless", "effortless", "elevate", "unlock"), decorative glyphs such as ✦ and ✨, and sparkle icons from icon libraries.
- Read each label aloud. Would a person who does this job say it?

## 5. One name per concept, everywhere

**Rule:** Pick one noun and one verb for each concept and use them in every string. Write each kind of date, time, amount and unit one way.

**Why:** Two names suggest two things. People wonder whether "intakes" and "forms" are different, and whether "initial" and "version 1" mean the same.

**Before → after:**

- A sidebar says "Surveys", the page title says "Forms", and the empty state says "No questionnaires yet". → "Forms" in all three.
- "3 total" in one card and "4 forms" in the next, both counting the same thing. → Use the same phrasing and make the numbers agree.
- A history list mixes "Initial" and "Version 2". → "Version 1" and "Version 2".
- A rota shows "12 Mar", "2026-03-12" and "3/12/26" in one column. → "12 Mar" in every row.

Two formats are fine when you can state the rule, such as "2 hours ago" today and "12 Mar" after that, or a short date in a list and the full date on its page. Compare the pattern, not the length: "4 May" and "30 June" are one format.

**Check:**

- Make a list of the nouns on the screen and group the synonyms. Any group with two members is a finding.
- `taste-scan` flags common synonym groups that appear in the same file, such as form, survey and questionnaire, and dates in more than one format.
- Check that the same count is phrased the same way everywhere.

## 6. Neutral palette, colour only carries meaning

**Rule:** Chrome is black, white and greys. Colour appears only where it means something.

**Why:** Tinted panels, coloured pills and accent-heavy dark themes are what generated UIs look like. When everything has colour, the colour that matters (an error, a selection, a live state) gets lost.

Rejected looks:

- A generic dark template with neon accents.
- Traffic-light pills: green border, light-green fill, green text.
- Rust or terracotta tinted pills and panels.
- Every panel, border and button at the same weight.

Show states with weight, icons, borders, fill against outline, and opacity. Build hierarchy from size and weight, not tint. This is a floor, not a look. Each project still gets its own world from its users and its field.

**Before → after:**

- Status pills "Active" in green, "Paused" in amber, "Archived" in red, each with a tinted fill. → Text with a small filled dot for Active, an outlined dot for Paused, and greyed text for Archived. Use red only if something needs action.
- A summary panel with a tinted beige fill and a thick border, at the same weight as the main content. → No fill. Separate it with space or one hairline.

**Check:**

- `taste-scan` lists selectors that set a saturated background or border on pills, badges, chips, tags, panels and cards.
- On the screenshot, cover the colour (view it in greyscale). Can you still tell what is primary, selected and wrong?
- Name what each colour means. A colour with no meaning goes.

## 7. Built for the field, at reference-level richness

**Rule:** The screen feels like something an expert in this field built for themselves, with real content from the first commit.

**Why:** Generic templates look generic because of generic content. Strong reference designs look good partly because their data is good. Realistic seed data does more for how a screen feels than matching any layout.

**Before → after:**

- A cycling coach's workout list shows "Workout 1", "Workout 2" and grey boxes. → "Tuesday threshold: 3 × 12 min at 95% FTP" with a small power-zone strip drawn the way coaches draw it.
- A cabin listing shows one stock photo. → A large photo with two stacked beside it, a clear title and price block, and the main actions in the header.

The bar is the best product in the category, adapted to this product, never copied. For a listing page, think of the best listing page you know.

**Check:**

- Is every name, number, date and photo plausible for this field? `taste-scan` and ui-copy-skill both flag placeholder text.
- Is there at least one domain-native visual where the field has one (a court diagram, a power-zone strip, a floor plan, a timeline)?
- Hold the screen next to the best product in the category. Where is it thinner?

## 8. Layout hygiene

**Rule:** Space, alignment and placement serve the task.

**Why:** Small layout faults make a screen feel unfinished even when the content is right.

- Balance the whitespace. Too much empty space and dead corners are both faults.
- Align to a grid.
- Put controls on the thing they control: video controls on the video, row actions on the row.
- A row with one main action responds anywhere on the row. It shows a cue before hover, such as a chevron, a tint on hover, and visible keyboard focus. Use a real link when it navigates, and a button when it expands or opens a dialog. People can still select its text, and other controls in the row work on their own. Rows with several equal actions keep separate controls, and rows that do nothing get no cue.
- Keep a few buttons per row, not a toolbar of equals.
- Choose dialog or page on purpose. Short decisions go in dialogs. Work that needs room goes on a page. Never open a dialog on top of a dialog. Swap its content, add a step, or use a page. Menus, date pickers and system prompts don't count.
- Use skeletons that match the real layout instead of spinners. Static chrome renders at once. Show one skeleton until the data arrives. Never flash an empty state before you know it is empty.
- State survives a reload. The active tab and shareable filters live in the URL. Private filters persist somewhere that isn't shared.
- Selecting something never moves its neighbours. If a selected tab turns bold, reserve the bold width.
- Amounts people compare down a table column are right-aligned with tabular figures, under a right-aligned header. Phone numbers, codes and years aren't amounts, so they stay left.
- Sibling screens share one content width, header and row style. A screen with a different job, such as an editor, can have its own.
- No off-colour background shows when the page is pulled past its edge.

**Before → after:**

- A video page with play and speed controls in a toolbar above the video. → Controls on the video.
- A settings page that resets to its first tab on reload. → The tab is in the URL.
- A prescriptions table where only a small "View" link at the end of each row opens the prescription. → The whole row opens it, with a chevron at the end.

**Check:**

- Screenshot at desktop and phone sizes. Walk the empty, loading, error, long-content and success states.
- Reload on a non-default tab or filter. Is it still there?
- Overscroll at the top and bottom on a phone-sized view.
- Switch between two sibling tabs at the same size. Does the content column, the header or the tab row move?
- Click a row away from its text, then select its text. `taste-scan` flags the same "View" or "Open" link on three or more rows.

## What good looks like

These were praised in real reviews. Use them as examples of the bar, not as layouts to copy.

- A detail page with one big photo and two stacked beside it, a clear title and price block, and the main actions in the header.
- A review panel where you can move between items without leaving it.
- Clean, quiet screens where the content carries the page.
- Hard design calls shown as rendered options side by side, not described in prose.

## One-off or pattern

Only patterns belong in this file. A pattern is a failure that would come back on another screen or another project. A one-off is specific to this data or this bug.

| Feedback | Kind | Where it goes |
|---|---|---|
| "The subtitle just repeats the title" | Pattern | Already pattern 2 |
| "Don't show how long search took" | Pattern | Already pattern 3 |
| "The opening hours for this shop are wrong" | One-off | Fix the data |
| "Dates show in UTC, not local time" | One-off | Fix the bug |
| "The map starts too far zoomed out" | One-off | Fix this screen |
| "Every table header shouts in capitals" | Pattern, if it recurs | Propose an addition |

## How this file grows

`/first-pass fix` sorts each piece of feedback into pattern or one-off. For a new pattern, it proposes an addition in this shape and adds it only after you approve:

```markdown
## N. Short name

**Rule:** One line.

**Why:** One or two lines.

**Before → after:**

- An invented example in a different field from the one that triggered it.

**Check:** How to catch it, deterministically if possible.
```

Write each rule with criteria for both directions, so it doesn't get over-applied. For example, pattern 1 cuts decorative badges, but it keeps a badge that changes what someone does next.
