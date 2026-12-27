# 5. A finished quiz reopens with its answers

## Problem

Opening a completed quiz lesson shows blank questions, as if it was never
done: the saved checks are cleared on a pass. The learner cannot look back at
what they answered or reread the explanations.

## Outcome

A completed quiz opens as a study page: the learner's answers, the right ones,
and every explanation. "Practice again" starts a clean run.

## Design

- **API:** add `GET /lessons/:id/quiz/attempts/passed`, returning the latest
  passed attempt with its answers and the same per-question feedback as a
  passing submit. 204 when there is none.
- Only a passed attempt may return `correctOptionIds` and explanations. A
  failed one must never leak them.
- Grade the stored answers again against today's lesson, because an author may
  have edited it. Questions added since then show as unanswered. The score
  shown is the stored one.
- **App:** when a quiz lesson is already completed, load that attempt into the
  existing `answers` and `quizResult` signals: the renderer already knows how
  to draw a locked, explained quiz.
- **Practice again** clears every answer (`retryQuiz()` keeps the right ones, so it cannot be reused as is). It pays nothing and can never undo
  the completion; say "Practice" so nobody expects XP.
- **Offline:** use a cached copy of the attempt if there is one, else open
  the quiz blank, as today.

## Where

- `apps/api/src/app/quizzes/`: `quizzes.controller.ts`, `quizzes.service.ts`
  (`respond()` builds the feedback, `localizedExplanations()` translates it),
  `quizzes.dto.ts`. `QuizAttempt.answersJson` already stores the answers.
- `libs/api-client/src/lib/quizzes.client.ts`
- `apps/student/src/app/pages/lesson.page.ts`: `hydrateChecks()`,
  `retryQuiz()`, `checkStore`.

## Watch out

- `order` options and `match` targets are shuffled before they are sent. Ids
  are stable, positions are not.
- Practice submits create real attempts. Check the attempt cooldown (429) and
  that `mastery.service.ts` uses the best score, so practice cannot lower
  mastery.
- The lesson footer checks `completion()` before `isQuiz()`, so a completed quiz has no submit button. Practice needs its own footer state.
- Completion is known only after `loadContext()`, which runs after the lesson is shown. Avoid a flash of blank questions.
- Badges that filter by score count any passing attempt, so a 100 % practice run could unlock a badge that pays. Leave attempts made after the completion out of that count, or ask David if that is acceptable.
- Failing a practice run must not show the "try again to finish" footer as if
  the lesson were open.
- One extra request when opening a completed quiz is fine; none for other
  lessons.

## Done when

- Pass a quiz, leave, come back: answers and explanations are there, in the
  lesson's language, also after a full reload.
- Practice again, fail, leave, come back: still completed, last passed
  attempt shown, no XP or coins changed (check the ledger).
- API tests: failed-only learner gets 204; another user's attempt is never
  returned; an edited lesson does not crash it.

Docs: `docs/05-student-app.md` (Quiz), `docs/06-content-authoring.md` (quiz).
