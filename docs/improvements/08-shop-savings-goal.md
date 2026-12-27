# 8. A savings goal in the shop

## Problem

A new learner has well under 100 coins, and the first thing the
shop showed was a 2,000-coin limited item. Coins pile up without a purpose and
the shop feels out of reach.

## Outcome

A learner picks something they want and sees every lesson bring it closer.

## Design

- **Pin one item** from its detail sheet: "Save for this". Pinning another
  replaces it. The first version has one goal, not a wishlist.
- **Progress on Today**, in the XP and coins card: thumbnail, name, bar,
  "120 of 250 coins". When reached: "You can get it now", linking to the item.
- **Order the shop** so something within reach is seen first. Keep the limited
  section, but put it after a short "Within reach" row: the three cheapest items the learner does not own and could buy with enough coins. `canBuy` is false when coins are short, so also accept the reason `insufficient_coins`.
- Store it on the server (`User.savingsGoalItemId`, nullable) so it follows the learner across devices.
- Return the goal in `GET /gamification/summary`: no extra request on Today.
- Buying the item clears the goal.

No amounts change, so the economy stays as it is.

## Where

- `prisma/schema.prisma`: `User`, `Item`
- `apps/api/src/app/items/items.controller.ts`, `items.service.ts`; the
  summary is built in `apps/api/src/app/gamification/gamification.service.ts`
- `libs/api-client/src/lib/items.client.ts`, `gamification.client.ts`
- `apps/student/src/app/pages/shop.page.ts`: `limited`, `regularUi`,
  `shopRank`, the detail sheet
- `apps/student/src/app/pages/today.page.html`: the `stats` card

## Watch out

- The goal can become impossible: item retired, limited window closed, premium
  lapsed, level too low, or already owned as a gift. Items are soft-deleted, so a foreign key never clears the goal: check it on every read. Hide it and offer a new pick; never show a dead goal.
- A limited item shows its plain end date. No countdown and no "hurry".
- Do not nag: no notification for the goal in this version.
- Hide it all when the shop flag is off.
- New user fields belong in the data export and the account purge.
- After the migration: `pnpm prisma:generate`, rebuild and restart the API.

## Done when

- Pin, earn coins, watch the bar move, buy, goal gone. On two devices.
- Each impossible case above is tested.
- A new learner sees at least one realistic item without scrolling at 390 px.

Docs: `docs/08-pets-and-shop.md` §7 (one goal ships; a full wishlist stays
later), `docs/05-student-app.md` (Shop, Today), `docs/02-data-model.md`.
