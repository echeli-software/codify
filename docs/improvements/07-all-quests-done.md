# 7. Finishing all daily quests is a moment

## Problem

Completing the last quest adds one quiet line on Today. The best day a
learner can have ends without a celebration.

## Outcome

Finishing the set feels like a small win, once a day.

## Design

The free version, which can be built without a decision:

- The first time Today is on screen with every quest done that day, the pet
  plays its equipped trick (default `spin`), with a short confetti burst and a
  line in the pet's voice.
- After that the quest section shows a finished state for the rest of the day
  instead of three full bars.
- Remember per user and local day that it played, so tab hops and reloads do
  not repeat it.
- With no pet yet, the mascot is there: show the line and skip the trick.

Optional, **only if David asks for it**: a coin bonus. Recommended amount 10
coins, no XP. It must be granted by the server in `QuestsService.onEvent`
when the last assignment completes, `flat`, with idempotency key
`quest-sweep:<userId>:<local date>`.

## Where

- `apps/student/src/app/pages/today.page.ts` and `.html`: `questsDone()`,
  `quests()`
- `libs/ui-ionic/src/lib/molecules/pet-portrait/pet-reaction.service.ts`:
  `cheer('levelUp')` plays the trick
- `apps/api/src/app/gamification/quests.service.ts`, for the bonus only

## Watch out

- Quests are usually finished inside a lesson, so the learner reaches Today
  after other celebrations. Wait until no overlay is open, and until a
  starter-nest prompt has closed.
- Cheers replay for 90 s when a portrait comes back on screen: a lesson cheer
  and this one must not both play.
- An empty quest list is not "all done".
- Quests finished yesterday must not celebrate this morning.
- Reduced motion: text only.

## Done when

- Plays once after the last quest, not again after a tab hop, a reload or a
  second sign-in on the same device that day.
- No API request is added.

Docs: `docs/07-gamification.md` §8, `docs/05-student-app.md` (Today).
