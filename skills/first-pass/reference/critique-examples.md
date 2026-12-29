# Critique examples

Reviewers give better UI critiques when they see examples of good ones first (Duan and others, UICrit, 2024). These examples are invented, but each one has the shape of a real review note. Use them to calibrate. They aren't the whole list of things to look for.

Each good finding names the place, says what is wrong in the person's terms, names the pattern, and gives a fix someone could apply in a minute.

## Good findings

**A bike marketplace, search results.**

> Results header: "42 of 318 matches" sits above a list of all 42 matches. It reads as if 276 are hidden. Pattern 3. Fix: "42 bikes match", or drop the count.

**A clinic booking flow, step 2.**

> Every step card repeats "Book your appointment" above its own question. The person knows where they are from the step bar. Pattern 2. Fix: show the title once, in the header.

**A team invoicing app, list page.**

> Status pills use a green fill for Paid, amber for Due and red for Overdue, each with a tinted border. Three colours compete, and none means "act now". Pattern 6. Fix: plain text with a dot. Use red only for Overdue.

**A recipe app, search.**

> Under the results: "Ranked by our hybrid relevance engine". Nobody choosing dinner needs this. Pattern 3. Fix: remove it.

**A volunteer-shift scheduler, dashboard.**

> A small capitalised "YOUR WEEK" label sits above the heading "This week's shifts". It says the same thing twice and adds a level. Pattern 2, and Impeccable's eyebrow ban. Fix: keep the heading only.

**A podcast analytics tool, episode page.**

> The sidebar says "Shows", the header says "Podcasts", and the empty state says "No series yet". Three names for one thing. Pattern 5. Fix: "Shows" everywhere.

**A cabin rental, listing page.**

> The heading "Your cozy escape, curated by feeling" could be any listing on any site. Pattern 4. Fix: say what it is: "Two-bedroom cabin, 10 minutes from the lake".

**A climbing gym app, route log.**

> A sort menu offers "Newest", "Oldest" and "Grade". Everyone logs today's climbs and wants newest first. Pattern 1. Fix: remove the menu and sort newest first.

**A survey tool, form editor.**

> "Responses are synthetic demo data" appears as a banner above the table. It makes the product feel like a mockup. taste.md override. Fix: remove it. List the fictional data in the handoff instead.

**A cycling coach's planner, phone size.**

> The weekly calendar squeezes seven columns into 390 px. Workout names cut off after three letters. Pattern 8. Fix: on phones, show one day per row with the full name.

**A parcel tracker, delivery list.**

> Eleven of twelve rows carry a "Delivered" badge, so the one parcel held at customs doesn't stand out. Pattern 1. Fix: remove the "Delivered" badges and mark only the held parcel.

**A plant nursery's watering planner, settings.**

> Flipping the **Frost alerts** switch also shows a "Frost alerts turned on" toast. The switch already says it. Pattern 2. Fix: remove the toast. Keep one for a save that fails.

## Weak findings, and how to fix them

| Weak | Why it is weak | Better |
|---|---|---|
| "Improve the visual hierarchy." | No place and no fix. | "The filter panel and the results list share the same weight, so neither leads. Drop the filter panel's border and background." |
| "The copy could be tighter." | No string named. | "'View and manage all of your invoices' under 'Invoices' repeats the title. Cut it." |
| "Consider adding a search bar." | Adds without a reason from the brief. | Only suggest an addition when the brief's "great" checks need it, and say which check. |
| "Looks clean and modern!" | Praise isn't a finding. | Say what meets a "great" check, or say nothing. |
