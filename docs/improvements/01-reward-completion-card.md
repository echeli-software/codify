# 1. Reward and completion card share the moment

## Problem

When a lesson completes, the reward toast (5 s, fixed to the bottom of the
screen) covers the completion card in the lesson footer. It hides the pet
growth line, which is the best part of the moment, and repeats the XP and
coins the card already shows.

## Outcome

Everything the learner earned is readable at once, without waiting and
without one element covering another.

## Design

The completion card is the anchor on the lesson page.

- While a completion card is showing for a grant, do not render the toast.
  The card takes over its extra lines: perfect-score bonus, quests completed,
  coins held back, invites and treats, boost started.
- Show at most two extra lines on phones, the rest behind a "+N more" button.
- Everywhere else (reviews, Today, shop) the toast stays as it is.
- Level-up, badge and streak-milestone overlays stay modal and come first.
- Keep calling `RewardOrchestrator.grant()`: it still drives counters, sound,
  haptics and analytics. Only where the result is drawn changes.
- Keep one `aria-live` announcement. Removing the toast must not make the
  reward silent for screen readers.

Rejected: showing the two in turn. It makes the learner wait 5 s for the pet.

## Where

- `apps/student/src/app/reward-overlays.component.ts`: toast template (`.rt`),
  `REWARD_TOAST_MS`. `engagement-prompts.component.ts` in `components/` waits
  on that constant.
- `apps/student/src/app/pages/lesson/lesson-completion-card.component.ts`
- `apps/student/src/app/pages/lesson.page.ts`: `completion`, `petGrew()`,
  `onRunnerCompleted()`.
- `libs/gamification-engine/src/lib/reward-orchestrator.service.ts`: `toast`.

## Watch out

- Lessons complete by five paths: reading, quiz, exercise, AI prompt and
  scenario. The last three go through `onRunnerCompleted()`.
- Offline completions have only an estimate and no server lines.
- With reduced motion the toast carries level-up and badge lines
  (`replacesOverlays`): the card must carry them too.
- Rewards within 800 ms collapse into one.

## Done when

- At 390 px no reward element overlaps the card, for each of the five paths.
- The pet growth line is visible as soon as the card appears.
- Leaving the lesson at once does not lose the reward message.
- Tests cover: toast suppressed with a card, toast shown without one, the
  reduced-motion lines.

Docs: `docs/07-gamification.md` §11, `docs/05-student-app.md` (Lesson player).
