# 10. The weekly recap, in the app

## Problem

A weekly recap already goes out on Monday as an email and an inbox entry, but
it has three numbers and its link opens plain Today. There is no place in the
app that shows a learner what their week added up to.

## Outcome

On Monday, a learner who studied last week can open a friendly page about it
and leaves wanting to start the new week.

## Design

- **A page, `/recap`,** in short sections: lessons finished, XP, best day,
  days studied, what the pet earned, and one suggested next lesson.
- **A card on Today, on Mondays only,** linking to it, until opened or
  dismissed. Decide whether to show it from `streak.week` in the summary,
  which Today already has: at least one studied day before today. No extra
  request.
- **Point the existing inbox entry and email at `/recap`** instead of
  `/today`.
- **API:** `GET /me/weekly-recap` for the last full week in the learner's time
  zone; 204 when they did nothing. Move the counting out of
  `WeeklyRecapService.run()` into a shared function, so the email and the page
  can never disagree.
- Only good news: no comparison with a better week and no "you missed 4 days".
- Private: no sharing in this version.

## Where

- `apps/api/src/app/engagement/weekly-recap.service.ts`; text in
  `apps/api/src/app/email/copy.ts`
- `apps/api/src/app/notifications/notification-kinds.ts`
- `apps/student/src/app/pages/notifications/notification-actions.ts`: what
  each inbox entry opens
- `apps/student/src/app/app.routes.ts`, and the Today page for the card

## Watch out

- The Monday job skips people who turned the recap email off. The page and the
  card must work for them too.
- There is no history of pet XP. What the pets earned can be added up from
  last week's XP rows (`pets.xpShare` of each, rounded down, without staff
  grants, only once the learner had an active pet). It may have gone to more
  than one pet, so say "your pets earned", not which one.
- Best day and days studied use local days, not UTC. Test Sunday night in a
  zone far from UTC and a week with a clock change.
- A purchase or gift is not study: count days by study sources, as the streak
  week does.
- Offline: cache the last answer, or show the usual offline state.

## Done when

- The numbers match the email for the same learner and week.
- Someone with no activity sees no card, and `/recap` shows a calm empty
  state with a lesson to start.
- The manual trigger (`POST /api/admin/engagement/weekly-recap/run`) produces
  an inbox entry that opens the page.
- A plain tab hop adds no request.

Docs: `docs/10-engagement.md` §1 (Weekly loop) and §3, `docs/05-student-app.md`
(new screen).
