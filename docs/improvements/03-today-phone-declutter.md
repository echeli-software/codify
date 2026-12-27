# 3. Less clutter on Today, on phones

## Problem

Seen at 390 px:

- The streak appears three times. Two are in the page (`cdf-streak-chip` in
  the hero and `cdf-streak-widget`, the week); find the third in the app
  shell header.
- There is an empty gap above the pet.
- The daily quest list is indented differently from the other cards.

## Outcome

Each fact appears once, and every card lines up on the same edges.

## Design

- Keep the streak in the shell header (always visible) and the streak week.
  Remove the chip from the hero, but only when the week is shown: the week is
  hidden when its cached data is from another day.
- Freezes must stay visible somewhere: the week widget already takes them.
- Find what causes the gap (portrait scene padding, promo banner or cached
  chip host, flex `gap` around empty hosts) and fix the cause, not with a
  negative margin.
- Fix the quest list's inset in the design-system component, not in the page.
- Consider merging the XP and coins card into the hero if it makes the first
  screen show the continue card and the first quest.

## Where

- `apps/student/src/app/pages/today.page.html`, `today.page.scss`
- `cdf-daily-quest-list` and `cdf-streak-widget` in `libs/ui-ionic`
- The app shell header, for the third streak

## Watch out

- `cdf-promo-banner` and `cdf-cached-data-chip` render nothing most of the
  time, but an empty host still earns a flex gap.
- Other users of the quest list and streak widget: check their stories.
- Screen readers must still get the streak and freezes.

## Done when

- At 390 px the streak count shows once in the header and once, as a week, in
  the page. Left and right edges of all cards match (measure them).
- Same for a learner with no pet, with an offline cached page, and with a
  promo banner.

Docs: `docs/05-student-app.md` (Today).
