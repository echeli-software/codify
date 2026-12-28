import { Logger } from '@nestjs/common';
import { extractQuizzes } from '@codify/lesson-schema';
import { checkTranslatedBody } from '../lessons/lesson-content.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { ContentLocalizer } from '../translations/content-localizer.service.js';

const logger = new Logger('QuizExplanations');

/**
 * Quiz explanations from the lesson's translation in the request locale,
 * by question id. Empty when the locale is the course's source, or the
 * translation is missing, outdated or no longer matches the source's
 * structure (the same rule `GET /lessons/:id` applies). Never throws:
 * the source explanation is the fallback.
 */
export async function localizedExplanations(
  prisma: Pick<PrismaService, 'lesson' | 'contentTranslation'>,
  localizer: Pick<ContentLocalizer, 'requestLocale'> | undefined,
  lessonId: string,
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!localizer) return out;
  try {
    const locale = await localizer.requestLocale();
    const lesson = await prisma.lesson.findFirst({
      where: { id: lessonId, deletedAt: null },
      select: {
        contentJson: true,
        module: { select: { course: { select: { sourceLocale: true } } } },
      },
    });
    if (!lesson || lesson.module.course.sourceLocale === locale) return out;
    const row = await prisma.contentTranslation.findFirst({
      where: {
        entityType: 'LESSON',
        entityId: lessonId,
        locale,
        field: 'contentJson',
        outdated: false,
      },
      select: { value: true },
    });
    if (!row?.value) return out;
    const checked = checkTranslatedBody(lesson.contentJson, row.value);
    if (!checked.ok) return out;
    for (const q of extractQuizzes(checked.doc))
      if (q.explanation) out.set(q.id, q.explanation);
  } catch (err) {
    logger.warn(
      `Quiz explanations fell back to the source (lesson=${lessonId}): ${String(err)}`,
    );
  }
  return out;
}
