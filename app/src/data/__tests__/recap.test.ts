import { buildRecap, RECAP_MINIMUM, recapYear } from '../recap';
import { climb } from '../test-climb';
import type { Gym } from '../types';

const gym: Gym = { id: 'gym', name: 'The Wall', steps: [], holdsMatchGrade: true };
const on = (month: number, day: number) => new Date(2026, month, day, 12).getTime();

it('looks back on the year before during January', () => {
  expect(recapYear(new Date(2027, 0, 31))).toBe(2026);
  expect(recapYear(new Date(2027, 1, 1))).toBe(2027);
});

describe('buildRecap', () => {
  const climbs = [
    climb({ id: '1', date: on(2, 1), result: 'flash', attempts: 1 }),
    climb({ id: '2', date: on(4, 1), attempts: 6 }),
    climb({ id: '3', date: on(4, 2), holdColor: 'red' }),
    climb({ id: '4', date: on(4, 2), result: 'project', attempts: 9 }),
    climb({ id: '5', date: on(4, 3), notYet: { date: on(3, 20), attempts: 1 } }),
  ];

  it('needs enough climbs in that year', () => {
    expect(buildRecap(climbs.slice(0, RECAP_MINIMUM - 1), [gym], 2026)).toBeNull();
    expect(buildRecap(climbs, [gym], 2025)).toBeNull();
  });

  it('adds up the year', () => {
    const recap = buildRecap(climbs, [gym], 2026);
    expect(recap).toMatchObject({
      sends: 4,
      attempts: 20,
      falls: 16,
      busiest: 4,
      // Five logged days, less the shared one, plus the day the last climb was started.
      days: 5,
      topColor: { id: 'blue', count: 4 },
    });
    expect(recap?.flashes.map((c) => c.id)).toEqual(['1']);
    expect(recap?.toughest?.id).toBe('2');
  });
});
