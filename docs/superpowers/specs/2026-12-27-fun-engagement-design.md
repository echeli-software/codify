# Fun and engagement round — design

Date: 2026-12-27. Branch: `feat/fun-engagement-round`.

## Why

A new learner was walked through onboarding, the first lesson (failing it
on purpose), the starter nest and the main tabs at 390 px. The systems are
all there; the moments between them are weak.

| #   | Finding                                                                                                                             | Change                                                                                                             |
| --- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 1   | A failed quiz wipes every answer, also the right ones. Leaving and coming back restores the wrong answers, locked.                  | "Try again" reopens only the missed questions; so does returning after a failed attempt.                           |
| 2   | The score of a failed quiz is below the fold; the footer only says "Try again". The text says "review the feedback": there is none. | The footer says how many were right and how many are left. A failed attempt explains the questions answered right. |
| 3   | The pet, the reason to come back, is never on screen in a lesson.                                                                   | A study buddy in the quiz footer reacts to each check (the Capybara before the first adoption).                    |
| 4   | The pet grows with every lesson and nobody is told.                                                                                 | The completion reward carries the growth; the completion card shows it, and says when a pet grew up a stage.       |
| 5   | After the first lesson, "Next lesson" leads away from the free starter nest, which only opens on Today.                             | With no pet yet, the completion card leads to the nest.                                                            |
| 6   | Before the first pet, Today opens on a square with initials.                                                                        | The mascot and one line: finish a lesson to meet your first pet.                                                   |
| 7   | The streak is a number; `cdf-streak-widget` exists and is used nowhere.                                                             | The week on Today, with what the next streak reward is.                                                            |
| 8   | Reviews due are only visible in Profile → Skill tree.                                                                               | A card on Today when at least one is due.                                                                          |
| 9   | Finishing all daily quests changes nothing.                                                                                         | A closing line.                                                                                                    |
| 10  | The starter nest can open on top of a celebration, and keeps the title "Choose your first pet!" after the adoption.                 | It waits for the celebration; the title follows the step.                                                          |

## Not in this round

- XP or a streak day for reviews, a bonus for finishing all quests, and a
  shop savings goal: they change the economy, so they need a decision.
- No countdowns, no paid randomness, no sad pets (docs/07 §16).

## Decided: the perfect-score bonus is for the first attempt

`earning.quizPerfectBonus` (10 XP / 5 coins) paid for any attempt that ended
at 100 %, also after failed ones, while a pass with one mistake ends the
lesson without it. Change 1 makes 100 % after a fail much easier, so the
bonus now pays only when the learner's first attempt at the lesson is 100 %.
Bonuses already paid stay.

## Approach

- The server stays the authority: `RewardResult.petGrowth`, and
  `streak.week` + `reviewsDue` on `GET /gamification/summary`, so Today
  makes no extra request.
- Considered and dropped: computing growth on the client (it would drift
  from the mentor rule) and new endpoints for the week and the due count
  (more cold-start requests).
