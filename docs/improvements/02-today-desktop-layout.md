# 2. Today uses the width on desktop

Do item 3 first: it settles what is on the page.

## Problem

On a wide screen Today is the phone layout stretched into one 960 px column
(`.today` in `today.page.scss`). Quests and league are below the fold while
the sides are empty.

## Outcome

At 1280 x 800 a learner sees what to do next, their streak and their quests
without scrolling.

## Design

From the `lg` breakpoint (1024 px), a grid under the hero:

- **Main (about 2/3):** continue learning, reviews due, recommendations.
- **Side (about 1/3):** streak week, XP and coins, daily quests, league,
  friends' activity.

The hero, promo banner and cached-data chip span both columns. Below `lg`
nothing changes. Raise the max width to about 1120 px.

DOM order is the phone order and also the keyboard and screen-reader order.
Wrap the two groups only if the phone order survives; otherwise place items
with grid areas and check that the tab order still makes sense.

## Where

`apps/student/src/app/pages/today.page.html`, `today.page.scss`.
Breakpoints: `docs/05-student-app.md` §1.

## Watch out

- The desktop side rail takes width too: measure the content area, not the
  window.
- Optional blocks (reviews, streak week, league, friends) can be missing: the
  side column must not leave holes, and a brand new learner has few of them.
- The coin badge is the target of the coin animation (`cdfCoinTarget`).
- Course cards and the streak week in a narrower column, with long pt-BR text.

## Done when

- Checked at 390, 768, 1024, 1280 and 1536 px, in both languages, light and
  dark, for a new learner and for one with every block showing.
- No horizontal scroll and no layout jump while the skeletons load.

Docs: `docs/05-student-app.md` (Today, responsive treatments).
