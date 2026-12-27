# 9. Pets with personality, and a scene when they grow up

Two parts that can ship separately. Do item 1 first: it settles what the
completion screen looks like.

## Problem

Every species reacts with the same 400 ms hop, so a capybara feels like a
robot. And when a pet reaches a new stage, the biggest moment in raising it,
the learner gets one line of text in a card.

## Design

**A. A reaction per species.** Give each species its own small cheer instead
of the shared hop: the frog leaps, the owl ruffles, the robot blinks, the
capybara barely moves and closes its eyes. CSS only, about 400 to 700 ms,
built from the parts the art already has. Start with the species in the
starter nest, and keep `hop` as the fallback for the rest. Tricks stay as they
are: they are things learners bought.

**B. A growth scene.** When a reward has `petGrowth.grewFrom`, show a short
overlay: the pet in its old stage, a flash, the pet in the new one, its name
and "is a teen now!", with one button. It can be skipped at once and lasts at
most 3 s before the button shows.

- Add it as a kind in `OverlayHostService`, so it queues with level-up and
  badges, and show it through `RewardOrchestrator`.
- All the data is in `PetGrowth` already (`art`, `stage`, `grewFrom`): no API
  change.

## Where

- `libs/avatar-art/src/lib/`: `pet.component.ts`, `pet-animations.scss`,
  `pet-tricks.ts`, `species/`
- `libs/ui-ionic/src/lib/molecules/pet-portrait/`: `pet-portrait.ts`,
  `pet-reaction.service.ts`
- `libs/gamification-engine/src/lib/overlay/overlay-host.service.ts`
- `apps/student/src/app/reward-overlays.component.ts`
- `apps/student/src/app/pages/lesson.page.ts`: `petGrew()`

## Watch out

- Separate audio work adds pet voices and a `grow` cue. Check whether it is
  merged; use its cue and do not add another.
- 200 pets share a few species, with accessories, frames and materials on top.
  An animation must not detach a hat.
- Many portraits can be on screen (League, Friends). Only the learner's own
  pet reacts.
- `docs/08-pets-and-shop.md` §10 and the art direction: outlined, friendly, never sad.
- The nickname is fine here, as only the owner sees it.
- Reduced motion: the scene shows the new stage at once, without a flash.
- A lesson finished offline has no growth data. Show nothing rather than
  guess.

## Done when

- A Storybook story shows every species' cheer at each stage, with an
  accessory.
- Growing up shows the scene once, after a level-up in the same reward, and
  never again for the same stage.
- Set a pet's XP just under a stage in the dev database to test it for real.

Docs: `docs/08-pets-and-shop.md` §4 and §10, `docs/07-gamification.md` §11 and
§16, `docs/10-engagement.md` §4.
