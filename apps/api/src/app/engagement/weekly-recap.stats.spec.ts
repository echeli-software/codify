import { lastRecapWeek, weeklyRecapStats } from './weekly-recap.stats.js';

type Ev = [source: string, amount: number, at: string];

const PETS = { xpShare: 0.5, adultXp: 2000 };

/** A tiny database that applies the week range itself. */
function db(
  events: Ev[],
  opts: { lessons?: string[]; pets?: { adoptedAt: string; xp: number }[] } = {},
) {
  type Where = { where: Record<string, { gte: Date; lt: Date }> };
  const within = (at: string, r: { gte: Date; lt: Date }) =>
    new Date(at) >= r.gte && new Date(at) < r.lt;
  return {
    xpEvent: {
      findMany: async ({ where }: Where) =>
        events
          .filter((e) => within(e[2], where['createdAt']))
          .map(([source, amount, at]) => ({
            userId: 'u',
            source,
            amount,
            createdAt: new Date(at),
          })),
    },
    progress: {
      groupBy: async ({ where }: Where) => {
        const n = (opts.lessons ?? []).filter((at) =>
          within(at, where['completedAt']),
        ).length;
        return n ? [{ userId: 'u', _count: { _all: n } }] : [];
      },
    },
    petInstance: {
      findMany: async () =>
        (opts.pets ?? []).map((p) => ({
          userId: 'u',
          xp: p.xp,
          adoptedAt: new Date(p.adoptedAt),
        })),
    },
  } as never;
}
const recap = async (tz: string, now: string, d: never) =>
  (
    await weeklyRecapStats(d, ['u'], tz, lastRecapWeek(new Date(now), tz), PETS)
  ).get('u');

describe('lastRecapWeek', () => {
  it('is Monday to Sunday, any day of the following week', () => {
    for (const now of ['2026-10-12T12:00:00Z', '2026-10-18T12:00:00Z'])
      expect(lastRecapWeek(new Date(now), 'UTC')).toEqual({
        start: '2026-10-05',
        end: '2026-10-11',
        from: new Date('2026-10-05T00:00:00Z'),
        until: new Date('2026-10-12T00:00:00Z'),
      });
  });

  it('follows the clocks: 167 h and 169 h weeks in New York', () => {
    const hours = (now: string) => {
      const w = lastRecapWeek(new Date(now), 'America/New_York');
      return (w.until.getTime() - w.from.getTime()) / 3_600_000;
    };
    expect(hours('2026-03-09T15:00:00Z')).toBe(167);
    expect(hours('2026-11-02T15:00:00Z')).toBe(169);
  });
});

describe('weeklyRecapStats', () => {
  it('puts Sunday night in its own week and day, far from UTC', async () => {
    // Kiritimati is UTC+14: Sunday 23:30 there is 09:30Z the same day.
    const d = db([
      ['LESSON_COMPLETE', 30, '2026-10-11T09:30:00Z'],
      ['LESSON_COMPLETE', 99, '2026-10-11T10:30:00Z'], // Monday 00:30
    ]);
    expect(
      await recap('Pacific/Kiritimati', '2026-10-12T00:00:00Z', d),
    ).toMatchObject({
      xp: 30,
      daysStudied: 1,
      bestDay: { date: '2026-10-11', xp: 30 },
    });
    // Pago Pago is UTC-11: Sunday 23:30 there is Monday 10:30Z.
    const west = db([['LESSON_COMPLETE', 30, '2026-10-12T10:30:00Z']]);
    expect(
      await recap('Pacific/Pago_Pago', '2026-10-12T20:00:00Z', west),
    ).toMatchObject({ bestDay: { date: '2026-10-11', xp: 30 } });
  });

  it('counts the first and last half hour of a week with a clock change', async () => {
    const d = db([
      ['LESSON_COMPLETE', 1, '2026-03-02T05:30:00Z'], // Monday 00:30 EST
      ['LESSON_COMPLETE', 2, '2026-03-09T03:30:00Z'], // Sunday 23:30 EDT
      ['LESSON_COMPLETE', 4, '2026-03-09T04:30:00Z'], // Monday 00:30 EDT
      ['LESSON_COMPLETE', 8, '2026-03-02T04:30:00Z'], // the Sunday before
    ]);
    expect(
      await recap('America/New_York', '2026-03-09T15:00:00Z', d),
    ).toMatchObject({ xp: 3, daysStudied: 2 });
  });

  it('study marks a day; gifts and prizes only add XP', async () => {
    const d = db(
      [
        ['LESSON_COMPLETE', 20, '2026-10-06T12:00:00Z'],
        ['DAILY_QUEST', 15, '2026-10-06T12:00:00Z'],
        ['LESSON_COMPLETE', 30, '2026-10-07T12:00:00Z'],
        ['ADMIN_GRANT', 500, '2026-10-07T12:00:00Z'],
        ['LEAGUE_PROMOTION', 100, '2026-10-08T12:00:00Z'],
      ],
      { lessons: ['2026-10-06T12:00:00Z', '2026-10-07T12:00:00Z'] },
    );
    expect(await recap('UTC', '2026-10-12T12:00:00Z', d)).toEqual({
      xp: 665,
      lessons: 2,
      daysStudied: 2,
      bestDay: { date: '2026-10-06', xp: 35 },
      petXp: 0,
    });
  });

  it('nothing studied is no recap, even with a league prize', async () => {
    const d = db([['LEAGUE_PROMOTION', 100, '2026-10-08T12:00:00Z']]);
    expect(await recap('UTC', '2026-10-12T12:00:00Z', d)).toBeUndefined();
  });

  it('pets: half of each row rounded down, from the first adoption, no staff grants', async () => {
    const events: Ev[] = [
      ['LESSON_COMPLETE', 100, '2026-10-05T12:00:00Z'], // before the pet
      ['LESSON_COMPLETE', 15, '2026-10-07T12:00:00Z'],
      ['BADGE_UNLOCK', 15, '2026-10-07T12:00:00Z'],
      ['ADMIN_GRANT', 500, '2026-10-07T12:00:00Z'],
    ];
    const pet = { adoptedAt: '2026-10-06T12:00:00Z', xp: 14 };
    const at = '2026-10-12T12:00:00Z';
    expect((await recap('UTC', at, db(events, { pets: [pet] })))?.petXp).toBe(
      14,
    );
    // An adult and a newer pet: only what the new one can have got.
    const adult = { adoptedAt: '2026-01-01T12:00:00Z', xp: 2000 };
    expect(
      (await recap('UTC', at, db(events, { pets: [adult, pet] })))?.petXp,
    ).toBe(14);
    // Every pet adult: the share goes nowhere.
    expect(
      (await recap('UTC', at, db(events, { pets: [{ ...pet, xp: 2000 }] })))
        ?.petXp,
    ).toBe(0);
  });
});
