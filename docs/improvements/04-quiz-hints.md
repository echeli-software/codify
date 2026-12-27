# 4. Hints for wrong quiz answers

## Problem

A wrong answer only says "Not quite". The explanation cannot be shown,
because it gives the answer away while the question can still be retried. So
the learner gets nothing to think with, and guesses.

## Outcome

After a wrong answer the learner sees a nudge in the right direction, written
by the author, that does not reveal the answer.

## Design

- New optional `hint` on a quiz question (plain text, up to 300 characters),
  next to `explanation`.
- The hint is **sent with the lesson**, unlike the answers and the
  explanation. That makes it work offline, and it is safe because authors
  write it knowing it is visible. Say so in the admin field's help text.
- Show it when a question is checked wrong, under "Not quite", and keep it
  visible while the learner retries. Never show it before a first try.
- No hint written: the screen stays exactly as today.
- In reviews (`/skills/review`) do not show hints: the answer is revealed
  right after.
- Using a hint costs nothing.
- Then write hints for the launch courses, both languages. This is most of
  the work and can be a second session.

## Where

- Schema: `libs/lesson-schema/src/lib/types.ts`, `schema.ts`
  (`quizAttrsSchema`), `quiz.ts` (`stripQuizAnswers` must keep `hint`),
  `structure.ts` (translation checks), `fixtures.ts`.
- Admin editor: `libs/ui-bootstrap/src/lib/organisms/lesson-block-editor/`,
  `tiptap/lesson-nodes.ts` and `node-views/quiz-block-view.ts`.
- Renderer: `lesson-block-renderer/lesson-interactive-blocks.ts` in the same
  `organisms` folder.
- Admin search: `apps/api/src/app/admin-ops/search.service.ts` lists the
  searched text fields.
- Content: `tools/content/lib/blocks.mjs`, `validate.mjs`, `courses/` and
  `courses/pt-BR/`.

## Watch out

- The field lives in the lesson JSON: no database migration, but old lessons
  and downloaded lessons do not have it.
- Translated lessons carry their own copy of the text. A missing translated
  hint must fall back to nothing or to the source, never break the lesson.
- A tiptap attribute that is not declared is dropped on save.
- `multi`, `order` and `match` questions need hints that fit them.

## Done when

- An author can write, save, reload and translate a hint in the admin.
- A wrong check shows it online and offline; a right one never does.
- A test proves the lesson response has `hint` but still no
  `correctOptionIds` or `explanation`.
- `tools/content` validation warns when a hint contains the text of a correct
  option.

Docs: `docs/06-content-authoring.md` (Interactive blocks),
`docs/05-student-app.md` (Quiz), `docs/20-launch-courses.md`.
