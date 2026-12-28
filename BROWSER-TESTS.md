# Codify — Browser Test Checklist

Manual smoke/acceptance tests to walk through in the browser. The whole
roadmap (Phases 0–13) is implemented; this exercises the user-facing surfaces.

> **Note on auth:** there's no real auth provider yet — login is a dev role
> picker (click a role). External integrations (Stripe, RevenueCat, Judge0,
> FCM, the LLM grader) run as **dev stubs**, so everything works offline but
> "real" payments/native/push are simulated.

## Services & URLs

| What               | URL                              |
| ------------------ | -------------------------------- |
| Student app        | http://localhost:4201            |
| Admin app          | http://localhost:4202            |
| API health         | http://localhost:3000/api/health |
| Public landing     | http://localhost:4201/welcome    |
| Certificate verify | http://localhost:4201/verify     |

All three should be running. If a page is blank, hard-refresh (the dev server
recompiles on first hit). Use Chrome; open DevTools for the offline tests.

> **Note on deployed environments:** the same checklist can be walked on a PR's
> preview (`https://pr-<n>.codify-student-staging.pages.dev` /
> `https://pr-<n>.codify-admin-staging.pages.dev`, commented on the PR by
> `preview.yml`) or on staging (`staging.codify.app`, `admin.staging.codify.app`).
> Those builds talk to the staging API with real Clerk sign-in and production
> security headers (CSP, COOP/COEP), so dev-only affordances — the role picker,
> `dev-token-*`, `POST /billing/dev/complete-checkout` — are not available there.

**Demo content:** a course named **“Codify Demo”** was seeded with one of every
lesson type (reading, exercise, AI prompt, scenario), all free. Find it via the
Catalog. (There are also many minimal probe-generated courses — ignore the ones
with random slugs.)

---

## 0. Public marketing site (no login)

- [x] Open `/welcome` → hero, feature cards, and a pricing section render.
- [x] “Start free” and “Verify a certificate” buttons are visible.
- [x] Click **Verify a certificate** → lands on `/verify` with a serial input.
- [x] Type a bogus serial `CDFY-0000-0000` → “No certificate matches that serial.”
- [x] (Come back here after earning a certificate in §6 to verify a real one.)

---

## 1. Student — sign in & home

Open http://localhost:4201 → you'll hit the dev login.

- [x] Click **Student** → lands on the **Today** screen.
- [x] Bottom tabs / nav let you reach Catalog, League, Friends, Profile, etc.
- [x] Today shows your streak, XP/level, and daily quests (may be empty early).
- [x] **Today** at 390 px: the streak count is only in the header, the week card
      shows the days (and banked freezes), there is no empty gap above the pet,
      and all cards share the same left and right edges. Same with no pet,
      with a promo banner and offline.
      _(Edges measured with a script; offline simulated by blocking the API.)_
- [x] **Today** at 1280 x 800: continue learning, the streak week and all three
      quests are visible without scrolling; from 1024 px there are two columns,
      below it the phone order. Tab moves down the left card, then the right
      column, then the recommendations.
      _(Measured at 390, 768, 1024, 1280 and 1536, light and dark, in both
      languages, for a new learner and one with reviews due.)_
- [x] A pet just under a new **stage** (set `PetInstance.xp` to 498 or 1998) and
      a lesson finished → the growth scene: old stage, flash, new stage, name,
      button; after the level-up, with one harp cue. A tap or Enter skips ahead.
      Reopening the lesson does not repeat it. Reduced motion opens on the new
      stage.
      _(390 en-US with a level-up, 1280 pt-BR dark to adult, 390 pt-BR reduced
      motion. The cue was checked by its start time, not by ear.)_
- [x] Storybook **Pets/Cheers**: every species' cheer at each stage; the hat
      stays on.
- [x] Finish the **last daily quest**, go back to Today → the pet plays its trick
      with a small confetti burst and says one line, the quest list becomes a
      finished card. It waits for a badge or the starter nest to close, plays
      once (tab hop and reload do not repeat it) and stays still under reduced
      motion.
      _(Quests set one lesson short in the dev database; 390 en-US, 1280 pt-BR
      and reduced motion. A new day with Today left open: unit test only.)_
- [x] On a **Monday**, having studied last week → "Your week in review" on Today.
      Open it → `/recap` with last week's numbers and a next lesson; back on
      Today the card is gone, also after closing it with ×. The inbox entry
      ("Open my week") opens the same page. Nothing studied → no card, and
      `/recap` shows a calm empty state. Offline → the last copy.
      _(Learner in Pacific/Kiritimati, where it was Monday, with rewards moved
      back three days in the dev database; 390 and 1280, both languages, light
      and dark. Email: the dev stub's row, no real delivery.)_
- [x] **Today** hero is your **pet portrait** (pet in its habitat and frame),
      never a human avatar; tapping it opens Pets. Finish a lesson → the pet
      plays its species' cheer once (nothing under OS "reduce motion"). With no pet it shows your
      initials. Same pet badge in the header; `/avatar` lands on Today.
- [x] **First run** (a brand-new dev user: sign in with `dev-token-student<N>` for an
      unused N): onboarding → first lesson → the starter nest opens on Today →
      adopt one and name it → the Today hero shows that pet in its habitat →
      Shop: buy a habitat (what you can afford is listed first; a new learner
      needs 250 coins, so top them up as the probe does) → League: your row has the pet badge → another
      student's `/u/<id>` shows the pet and its nickname. Automated by
      `node tools/scripts/probes/pets-identity-browser.mjs --phase=4`.

---

## 2. Student — catalog & course detail

- [x] Go to **Catalog** → a grid/list of published courses loads.
- [x] Open **“Codify Demo”**.
- [x] Course detail shows the title, description, and a curriculum **path** of 4
      lesson nodes (reading, exercise, AI prompt, scenario), all marked free.
      Your pet stands beside the next lesson; tapping a node shows it in the
      card pinned to the bottom, with **Open lesson** and the download button.
- [x] A **Download for offline** button is present (used in §9).

---

## 3. Student — lesson types (the core experience)

Open **Codify Demo** and do each lesson. Each completion should fire a reward
animation (XP + coins fly up) and mark the lesson done.

### 3a. Reading

- [x] Open **“Welcome (reading)”** → formatted text renders.
- [x] Tap **Mark as complete** → reward animation; lesson shows Completed.

### 3a-2. A finished quiz

- [x] Answer a question wrong → its hint is under "Not quite", also with the
      network off; fail and **Try again** → the hint stays until you get it
      right. A right answer shows none. (After a reload it is
      back with the next wrong answer.)
- [x] Admin: write a hint in a quiz block, save, reload, and translate it.
- [x] Pass a quiz with one wrong answer, leave and reload → your answers, the
      right ones and every explanation are there, in the lesson's language.
- [x] **Practice again** → blank questions; fail it → "only practice", still
      completed after a reload, with the last passed attempt. XP and coins do
      not move.
      _(Checked with a script, comparing the XP and coin ledger.)_

### 3b. Exercise (auto-graded code)

- [x] Open **“Sum two numbers (exercise)”** → a code editor with starter code.
- [x] Click **Run** (starter is empty) → visible tests show as **FAIL**.
- [x] Replace the body so it returns `a + b`, e.g.
      `function solution(a, b) { return a + b; }`
- [x] Click **Submit** → **PASS / 100%**, “Solved!”, reward animation.
- [x] Immediately submit again → blocked by the rate limit (wait a few seconds).
- [x] (Optional) Submit `while(true){}` → caught as **TIMEOUT** (sandbox kills it).

### 3c. AI prompt (rubric-graded)

- [x] Open **“Explain error handling (AI-graded)”** → prompt + a rubric checklist.
- [x] Submit a weak answer (e.g. “use try it”) → low score, criteria show ✗.
- [x] Wait ~3s, then submit a strong answer such as:
      _“In JavaScript you handle errors with a try/catch block: risky code goes
      in try and the catch clause receives the Error so you can react. It
      matters because an unhandled error can crash the program or leave the user
      stuck; catching lets you recover gracefully.”_
- [x] → **Passed**, the rubric items light up green, reward animation.
- [x] Submit the exact same answer again → served from **cache** (a “cached” tag).

### 3d. Scenario (branching dialogue)

- [x] Open **“The angry customer (scenario)”** → a dialogue bubble + choice buttons.
- [x] Choose **“Apologise and investigate”** → advances to the next node.
- [x] Choose **“Offer a refund or reship”** → **Scenario complete**, outcome
      shown (resolved), reward animation.
- [x] Click **Play again** → restarts at the first node; pick a different branch
      (e.g. “Blame the courier”) → completes with a different outcome, **no
      second reward**.

---

## 4. Student — rewards & gamification surfaces

- [x] During §3, confirm XP/coin counters in the header increase.
- [x] If you cross a level threshold, a **level-up** celebration plays.
- [x] Finish a reading, a quiz, an exercise, an AI prompt and a scenario → the
      completion card alone shows XP, coins, quests and bonuses; no toast
      covers it. On a phone "+N more" opens the rest. Leave at once → the toast
      follows you to the next page.
      _(Checked with a script at 390 and 1280, in both languages.)_
- [ ] **Sounds** (speaker on): right answers in a row climb the scale, a wrong
      one is a soft slumping pluck and starts over; finishing plays a short phrase
      and the level-up fanfare starts with its overlay, not before.
- [ ] Tap your pet (Today, or beside the quiz button) → it speaks in its
      species' voice. Tap it fast → no stutter.
- [ ] **Sounds elsewhere** (speaker on): a review answers right or wrong; a
      nest opens with a rattle and pop; a pet answers when you choose, name
      or dress it; browsing, tabs and errors stay silent.
- [ ] iPhone and Android app: receive a push with the app closed → the
      three-note Codify sound plays, not the phone's default.
- [ ] iPhone: play music in another app, then use Codify → the music keeps
      playing.
- [ ] **Reviews pay**: with reviews due, pass one → "+5 XP", the header XP
      goes up and today is filled on the streak week; no second sound over the
      result. Miss one → no reward shown. The sixth pass of the day pays 0. A
      lesson quest does not move, an XP quest does.
- [x] **Shop** page → buy an affordable item with coins (coin balance drops),
      try-on preview works; premium items are flagged. There is no countdown
      anywhere: a limited card shows a plain date ("Available until 31 Dec").
- [x] **Pets** page → **Look**: pick a frame, a habitat and a trick you own (or
      "None"); the preview updates at once. Reload → the picks are still
      selected. "Find more in the shop" opens the Shop on that slot.
- [x] **Pets** → Look → **Colour**: 12 swatches, the picked one is pressed and
      the portrait disc changes on Today, Profile and the League at once.
      With a habitat equipped the habitat fills the portrait, and a hint
      under the swatches says so.
      Offline: the swatches are disabled with a hint; equipping a frame still
      works, shows "queued", and syncs when you go back online (§9).
- [x] **Pets** → rename → a blocked word shows "Pick another name." inline and
      is not saved.
- [x] **League** and **Today** show the weekday the league resets. While a
      boost runs, the header shows a pill: "2x" on a phone, "2x XP · Boost
      active" on a wide screen (no time left on either, nothing floating).
- [x] **League** page → you're placed in a weekly league cohort with a leaderboard.
      Every row is a 32 px pet badge in its owner's colour (two students with
      the same pet differ in colour); names visible; **no pet nicknames**; no
      human avatars. Your own row has no Report; other rows have **Report**.
- [x] **Report** a league row → pick a reason → "Thanks. Our team will take a
      look." Report the same row for the same reason again → still one report
      in the admin queue. Offline the Report button is disabled.
- [x] **Friends** page → search/add a friend, send a nudge (rate-limited).
      Rows show pet badges and a **Report** button, never a nickname.
- [x] **Shop**, a new learner at 390 px: "Within reach" shows three affordable
      items without scrolling, above the limited one. Open one → **Save for
      this** → bar and "75 of 150 coins". Today shows the same goal; finish a
      lesson → it moves, also on a second device. With enough coins: "You can
      get it now" → opens the item → buy → the goal is gone.
      _(Coins set in the dev database; 390 and 1280, both languages, light and
      dark.)_
- [x] A goal that can no longer be bought is never shown: Today offers "Pick
      something new to save for", and × closes that for good.
      _(Browser: a premium or level-locked item. Retired, closed sale, season
      over and already owned: unit tests.)_

---

## 5. Student — subscription (dev checkout)

- [x] **Subscription** page → current plan state + a list of plans with prices.
- [x] Click **Subscribe** on a plan → redirected to the dev success page, which
      completes the stubbed checkout → status becomes **TRIALING/ACTIVE**.
- [x] Back on Subscription, **Manage subscription** opens the (stub) portal.
- [x] Find a course with **paid** lessons → before subscribing it shows a
      paywall; with an active plan covering its category, the lessons unlock.
- [ ] (Mobile-only bits — “Restore purchases” + store IAP — are hidden on web by
      design; they only appear inside the native shell.)

---

## 6. Student — certificate of completion 🎓

- [x] Finish **all four** lessons in **Codify Demo** (§3).
- [x] On the course detail page a **“Get your certificate”** card appears.
- [x] Click it → **Certificate earned**; click **View certificate** →
      `/verify/CDFY-XXXX-XXXX` shows the branded certificate image + your name.
- [x] Copy that URL into a fresh tab (or incognito, logged out) → it still
      verifies (the URL is **public**).
- [x] **Profile** page → a **Certificates** section lists it, plus an **invite
      link** (referral share URL).

---

## 7. Student — profile & settings

- [x] **Profile** → your pet in a card portrait (nickname line, "Change look"
      → Pets); no human avatar. Another student's profile (`/u/<id>`) shows
      their pet portrait, nickname and species, and a "…" menu with **Report**.
- [x] **Profile** → change **Display name** → it saves (toast/checkmark).
- [x] Switch **Language** (pt-BR / en-US) → chrome strings update.
- [x] Toggle **theme** (light/dark) if present → persists on reload.

---

## 8. Admin app (sign in as Admin at :4202)

_Walked on 2026-12-07 in headless Chrome (puppeteer) at 1280 and 390. Notes:
the AI prompt rubric is now a form builder, not JSON; Python exercises could not
be verified locally then (they now run with `DEV_PYTHON_PATH`), JavaScript was used; item editing and
the price amount field were re-checked after their fixes._

- [x] Open http://localhost:4202 → dev login → click **Admin** (Student is denied).
- [x] **Courses** → list loads; open a course → edit metadata, see modules/lessons.
- [x] Create a course → add a module → add a lesson.
- [x] **Lesson editor**: change a lesson’s **type** to EXERCISE / AI_PROMPT /
      SCENARIO → an **“Edit …”** button appears linking to the type editor:
  - [x] **Exercise editor** → set starter/solution + tests JSON, **Verify
        solution** → “passes”.
  - [x] **AI prompt editor** → edit the rubric JSON, type a sample answer,
        **Grade sample** → per-criterion preview.
  - [x] **Scenario editor** → edit the graph JSON, **Save** (invalid graphs are
        rejected with a reason).
- [x] **Plans** → create/edit a plan, set price(s), sync to (dev) Stripe; set a
      RevenueCat entitlement id.
- [x] **Items** → manage shop items (create, price, flag premium/limited).
- [x] **Gamification** → review quests/badges/multipliers config.
- [x] **Reports** (`/user-reports`) → open reports show the reported pet
      portrait, reason, reporter and the name snapshot. **Clear nickname**
      (confirm) closes the report, clears the pet's name and writes
      `user.report_resolved` to the audit log; Dismiss changes nothing.
- [x] **Pets** tab on a user → shows the pet items they own and can clear a
      nickname. Config `identity.publicBaseMaterial` on → rare-looking pets
      appear plain on the League and profiles (the owner's Pets page is
      unchanged).
- [x] **Categories** → CRUD.
- [x] On a course, toggle **Capstone** (if surfaced) — capstone courses issue a
      “Capstone Certificate”.
      _Toggle checked (badge appears, persists). A learner finished the four
      lessons of a capstone course (through the API), claimed the certificate
      on the course page and opened it: `/verify/<serial>` shows "Capstone
      certificate"._

---

## 9. Offline (PWA) — student app

Use Chrome DevTools → Network → **Offline**.

- [x] On Course detail, click **Download for offline** → progress completes,
      button shows Downloaded.
- [x] Go **Offline** (DevTools) → open a **downloaded** lesson → it still renders
      from local cache.
- [x] Complete a lesson while offline → it’s queued (“Saved offline”).
- [x] Go back **Online** → the queued completion **syncs** automatically (reward
      reconciles).
- [x] Finish a quiz of a course that is **not downloaded** while offline, go to
      Today, then **Online** → the quests update by themselves.
- [x] Reload while **Offline** → the header badge and Today still draw your pet
      portrait (initials with no pet); no provider profile photo is ever
      requested.
- [x] **Offline** on Pets → Look: equip a frame → it queues; **Online** → it
      replays and the frame sticks.
- [x] **Downloads** page → lists downloaded courses; you can remove one.

---

## 10. Quick sanity / regression

- [x] API health returns `{"status":"ok"}` at `/api/health`.
- [x] No red errors in the browser console during the happy paths above.
- [x] Reward animations don’t double-fire on a single completion.
- [x] Re-completing an already-finished lesson does **not** award XP again.
- [x] iPhone Safari → the tab bar and the lesson footer are fully visible above
      the browser toolbar (simulator, iOS 26.5).
- [x] TalkBack → a wrong answer with its hint, the quiz score, the reward, the
      pet's new stage, a review result and a savings goal are read out
      (Android 16 emulator).

---

### If something is broken

- Blank page → hard refresh; check the relevant server log:
  `/tmp/codify-api.log`, `/tmp/codify-student.log`, `/tmp/codify-admin.log`.
- API 500s → check `/tmp/codify-api.log`.
- To reseed the demo course: `node tools/scripts/seed-demo-course.mjs`.
