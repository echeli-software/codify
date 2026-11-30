import type { PrismaService } from '../prisma/prisma.service.js';
import { toTests } from '../exercises/exercise-tests.js';
import type { ContentLocalizer } from '../translations/content-localizer.service.js';
import {
  localizeExercise,
  localizeScenario,
} from '../translations/runner-localization.js';
import type { OfflineExerciseStub, OfflineScenario } from './lessons.dto.js';

/**
 * Runner content shipped in the offline bundle (docs/16 §5): the scenario
 * graph (played locally, `scenario_complete` queued) and the exercise stub
 * — starter code, visible tests and language only. Never the reference
 * solution, the custom harness or hidden tests. Both are served in the
 * caller's content locale (docs/11 §3), like the online endpoints.
 */
export async function offlineRunners(
  prisma: PrismaService,
  lesson: { exerciseId: string | null; scenarioId: string | null },
  localizer?: ContentLocalizer,
  sourceLocale?: string,
): Promise<{ scenario?: OfflineScenario; exercise?: OfflineExerciseStub }> {
  const [scenario, exercise] = await Promise.all([
    lesson.scenarioId
      ? prisma.scenario.findUnique({
          where: { id: lesson.scenarioId },
          select: { id: true, graphJson: true, updatedAt: true },
        })
      : null,
    lesson.exerciseId
      ? prisma.exercise.findUnique({
          where: { id: lesson.exerciseId },
          select: {
            id: true,
            language: true,
            entryFunction: true,
            starterCode: true,
            visibleTestsJson: true,
            hiddenTestsJson: true,
          },
        })
      : null,
  ]);
  const out: { scenario?: OfflineScenario; exercise?: OfflineExerciseStub } =
    {};
  if (scenario) {
    out.scenario = {
      id: scenario.id,
      graph: (await localizeScenario(localizer, sourceLocale, scenario)).graph,
      updatedAt: scenario.updatedAt.toISOString(),
    };
  }
  if (exercise) {
    const text = await localizeExercise(localizer, sourceLocale, exercise);
    out.exercise = {
      id: exercise.id,
      language: exercise.language,
      entryFunction: exercise.entryFunction,
      starterCode: text.starterCode,
      visibleTests: toTests(exercise.visibleTestsJson).map(
        ({ id, name, args, expected }) => ({
          id,
          name: text.testName(id, name),
          args,
          expected,
        }),
      ),
    };
  }
  return out;
}
