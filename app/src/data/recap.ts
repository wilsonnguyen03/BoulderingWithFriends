import type { HoldColorId } from '@/theme';
import { isRock } from '@/theme';
import type { Climb, Gym } from './types';

/** Fewer climbs than this and there is no story to tell yet. */
export const RECAP_MINIMUM = 5;

/** In January people look back, so the recap stays on the year that just finished. */
export const recapYear = (now: Date) =>
  now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();

const isTopped = (climb: Climb) => climb.result !== 'project';

export type Recap = NonNullable<ReturnType<typeof buildRecap>>;

export function buildRecap(all: Climb[], gyms: Gym[], year: number) {
  const climbs = all
    .filter((climb) => new Date(climb.date).getFullYear() === year)
    .sort((a, b) => a.date - b.date);
  if (climbs.length < RECAP_MINIMUM) return null;

  const months: Climb[][] = Array.from({ length: 12 }, () => []);
  const days = new Set<string>();
  const colors = new Map<HoldColorId, number>();
  for (const climb of climbs) {
    const date = new Date(climb.date);
    months[date.getMonth()].push(climb);
    days.add(date.toDateString());
    // A climb that took more than one visit was also a day on the wall back when it started.
    const started = climb.firstTried && new Date(climb.firstTried);
    if (started && started.getFullYear() === year) days.add(started.toDateString());
    if (!isRock(climb.holdColor)) {
      colors.set(climb.holdColor, (colors.get(climb.holdColor) ?? 0) + 1);
    }
  }
  const busiest = months.reduce((top, month, i) => (month.length > months[top].length ? i : top), 0);
  const [topColor] = [...colors].sort((a, b) => b[1] - a[1]);

  // Hardest is per place: grades are never compared between gyms.
  const places = gyms
    .map((gym) => {
      const here = climbs.filter((climb) => climb.gymId === gym.id);
      const hardest = here
        .filter(isTopped)
        .reduce<Climb | undefined>(
          (top, climb) => (!top || climb.grade.difficulty > top.grade.difficulty ? climb : top),
          undefined,
        );
      return { gym, count: here.length, hardest };
    })
    .filter((place) => place.count > 0)
    .sort((a, b) => b.count - a.count);

  const topped = climbs.filter(isTopped);
  const attempts = climbs.reduce((sum, climb) => sum + climb.attempts, 0);
  const toughest = topped.reduce<Climb | undefined>(
    (top, climb) => (!top || climb.attempts > top.attempts ? climb : top),
    undefined,
  );

  return {
    year,
    climbs,
    days: days.size,
    months,
    busiest,
    sends: topped.length,
    flashes: climbs.filter((climb) => climb.result === 'flash'),
    attempts,
    falls: attempts - topped.length, // every try that did not end at the top
    topColor: topColor && { id: topColor[0], count: topColor[1] },
    places,
    toughest: toughest && toughest.attempts >= 4 ? toughest : undefined,
  };
}
