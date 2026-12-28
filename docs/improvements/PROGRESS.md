# Improvements round: progress

Branch `feat/improvements-round`, worktree `../codify-improvements`, off
`origin/master` at `a99d138`. Order: 1, 3, 2, 5, 4, 7, 9, 10, 8, 6. Nothing is
pushed, merged or deployed.

Own environment: database `codify_improvements`, Redis db 5, API :3100,
student :4301, admin :4302. The API runs from `node apps/api/dist/main.js`
with the worktree's `.env`; the apps from `nx serve <app> --port …` with
`--define.CODIFY_API_URL`.

| Item | State | Commit                                                                      |
| ---- | ----- | --------------------------------------------------------------------------- |
| 1    | Done  | "feat(student): reward lives in the completion card"                        |
| 3    | Done  | "feat(student): less clutter on Today"                                      |
| 2    | Done  | "feat(student): Today uses the width on desktop"                            |
| 5    | Done  | "feat: a finished quiz opens with its answers and explanations"             |
| 4    | Done  | "feat: hints for wrong quiz answers"                                        |
| 7    | Done  | "feat(student): finishing all daily quests is a moment"                     |
| 9    | Done  | "feat(student): each species has its own cheer, and growing up has a scene" |
| 10   | Done  | "feat: the weekly recap has a page in the app"                              |
| 8    | Done  | "feat: save for a shop item, and show what is within reach first"           |
| 6    | Done  | "feat: passed reviews earn XP and keep the streak"                          |

## 1. Reward and completion card

Choices:

- All extra lines show from 768 px up; two and "+N more" below.
- Order in the card: level-up, milestone, badge, quests, invites, treats,
  boost, bonuses, coins held back, session streak, multipliers.
- Leaving within 1.5 s of the reward moves the toast to the next page. After
  that it counts as read and does not appear again.

## 3. Less clutter on Today

Choices:

- XP and coins stay in their own card (items 2 and 8 need it). Moving the
  quests above it brings the first quest onto the first screen instead.
- The level badge stays in the hero: an earlier decision (F39) put it there.
- The gap came from empty component hosts earning a flex gap: promo banner,
  cached-data chip and friends' activity now hide when empty.

## 2. Today on desktop

Choices:

- The side column is at least 300 px: seven streak days do not fit in a third
  of the 1024 px layout.
- A skeleton holds the streak week's place while loading, on phones too.
- A learner's reviews card arrives with the summary and moves the
  recommendations down once (layout shift 0.015); no placeholder, because most
  learners have no reviews due.

## 5. Come back to a finished quiz

Choices:

- "Practice again" is a clean run with its own footer; it needs the network, is
  never queued and stores nothing. "Back to my answers" or leaving ends it.
- The copy shown is the latest passed attempt, so a passed practice replaces
  it. The score is the one stored; the feedback follows today's questions, and
  one added since says "Not answered".
- Badges: a quiz counts with its first passed attempt, in every badge rule.
- Opening a quiz now waits for the course progress (4 seconds at most, then it
  uses the cached copy), so finished questions never flash up blank.

Checked against the real database by hand, not by an automated test: the badge
SQL.

## 4. Hints for wrong quiz answers

550 hints: 275 questions, English and pt-BR, all launch courses.

Choices:

- The hint stays through the retry on the same visit. After a reload it comes
  back with the next wrong answer; nothing new is stored for it.
- The content check only warns about a missing or revealing hint, as the brief
  says, now for pt-BR too.
- Fixed on the way: the admin editor saved an empty paragraph after a lesson
  ending in a quiz, code block or callout, and then its translation could not
  be saved. Two launch questions were reworded (`"10" + "5"`, and "melhor
  mudança" in pt-BR).

Noted, not changed: a few "put in order" questions have a second defensible
order (AI for Developers 31, Tech Career 10).

Run `node tools/scripts/seed-launch-courses.mjs` on any database that already
has the courses: hints live in the lesson content.

## 7. Every daily quest done

Free version only: no coins, no new sound (the last quest already plays
`quest`). The pet's trick, 24 pieces of confetti and one line.

Choices:

- Plays once per set of quests, remembered on the device per learner. On a
  second device it can play once more.
- Only when the server says so, never from the offline estimate. The finished
  card itself does show offline.
- It replaces the lesson hop instead of following it.
- If Today is scrolled down, it scrolls up so the pet can be seen.
- Today now reloads when it is reopened on a new day or by another learner, and
  after offline lessons sync while it is open.

## 9. Pets with personality, and a growth scene

Choices:

- All ten species got their own cheer, not only the starter nest's; monsters
  keep the hop.
- The whole pet moves, so a hat or scarf never comes off. Only eyes, wings,
  tail and antenna move on their own.
- The scene comes after the level-up and before streak, badge and league. The
  button shows after 2 s; a tap or Enter skips ahead, Escape closes.
- Sound: no new cue. `grow` moved from the lesson card to the moment the pet
  changes in the scene, so it no longer overlaps the level-up.
- Under reduced motion the scene still shows, already on the new stage.
- A lesson finished offline shows no scene. A quiz finished offline shows it
  only if its result arrives while the lesson page is still open.
- "Teen" is the brief's wording; the completion card keeps its older "New
  stage: Young".

Only checked by its start time, not by ear: the `grow` cue.

## 10. Weekly recap in the app

Choices:

- The card uses a new `streak.studiedLastWeek` in the summary, not
  `streak.week`: on a Monday that strip no longer holds last Monday, so someone
  who studied only then would have got the email but no card.
- A prize or a gift alone is not a week studied: no email, no recap.
- "Your pets earned" counts from the oldest pet still growing, so it can be low
  but never too high. Hidden at zero.
- The best day leaves staff grants out; the XP total keeps them, like the email.
- The email button now says "See my week". The inbox button says "Open my week".
- The page asks again only for another learner or day, after a failed or offline
  load, or when a lesson was done since.
- A learner who turned the recap email off gets no inbox entry either (as
  before), but still gets the card and the page.

Known, not changed: a lesson done offline on Sunday and synced on Monday counts
in the new week.

Not verified: the email in a mail client.

## 8. Savings goal in the shop

Adds a migration (`20261228000000_savings_goal`, one nullable column).

Choices:

- "Save for this" shows only when coins are all that is missing. It takes the
  place of the disabled "Buy & wear now".
- When the goal can no longer be bought, Today offers "Pick something new to
  save for" until the learner closes it or picks again.
- Stopping names the item, so an old screen cannot remove a goal picked since on
  another device.
- "Within reach" shows only with no filter on. Its items stay in the full list.
- No new sound, no toast: the bar appearing in the sheet is the answer.
- The shop now refreshes when the learner did something elsewhere (four
  requests, never on a plain tab hop).
- Fixed on the way: an item sheet stayed open over the next page after Back, and
  the limited item's button was cut off in Portuguese.

## 6. Reviews earn XP and keep the streak

Adds a migration (`20261228010000_review_reward`, the `REVIEW` source for XP and
coins). Values as in the "Decided" table.

Choices:

- `earning.review` refuses 0 for XP and for the daily limit, because the streak
  week is drawn from XP rows. So review pay cannot be switched off in the admin.
- The reward is drawn in the review result, not in a toast: the toast covered
  "Next".
- No reward cue at all during a review, also when it completes a quest: the
  result has just played `correct`. A level-up or milestone still plays its own
  cue with its overlay; with reduced motion there is no overlay and no cue.
- Past the daily limit the page says nothing about it.
- The "bonus events" card no longer opens after a review: it covered the next
  question.
- A repeated request returns the first answer. It is stored in
  `IdempotencyRecord` and deleted by the account purge.
- Fixed on the way: explanations in reviews were in English for pt-BR learners.

## Follow-up: what had only been unit tested

Done on 2026-12-27, against the worktree's own database.

How:

- Browser: network really off, two learners on one device without a reload,
  and a second API plus a browser clock moved to Monday 28 December.
- Real database: the account purge, and recap weeks with a clock change (New
  York and Paris).
- TalkBack 16 with Chrome on an Android 16 emulator, reading its speech log in
  English.
- Safari on an iPhone 17 Pro simulator (iOS 26.5), English and pt-BR.

Found and fixed:

- Today did not refresh after a queued quiz synced, when the device could not
  grade it (course not downloaded).
- TalkBack never read a wrong answer or its hint, the quiz score, a review
  result, the savings goal or the pet's new stage. The live region came in
  together with its text, or the answers locked in the same moment.
- TalkBack read a reward as "+15XP+8coins", and an active boost as "status".
- Safari on iPhone hid the lower part of the tab bar and the lesson footer
  under its toolbar (`100vh`, older than this round).
- The "bonus events" card, once open, stayed over the next lesson or review.

Known, not changed:

- TalkBack reads the header's coin and XP counts as a bare number, and says
  "status" now and then.
- On the emulator Chrome painted a wrong strip on Today, different with each
  graphics mode, while the page itself was right. Not seen in Safari or
  desktop Chrome: worth a look on a real Android phone.

Not verified: a physical phone, VoiceOver, a mail client.
