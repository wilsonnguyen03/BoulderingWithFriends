import type { Climb } from './types';

const ordinals = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth'];
const ordinal = (n: number) => {
  if (ordinals[n]) return ordinals[n];
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return `${n}${teen ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;
};

const isTopped = (climb: Climb) => climb.result !== 'project';

/** Grades are only compared within one gym: blue at one gym is not blue at another. */
export function isNewBest(climb: Climb, climbs: Climb[]) {
  if (!isTopped(climb)) return false;
  const earlier = climbs.filter(
    (other) => other.id !== climb.id && other.gymId === climb.gymId && isTopped(other),
  );
  return (
    earlier.length > 0 &&
    earlier.every((other) => other.grade.difficulty < climb.grade.difficulty)
  );
}

export function nuggetFor(climb: Climb, climbs: Climb[], gymName: string) {
  const { label } = climb.grade;
  if (climb.result === 'project') return 'It will still be there next session. Probably.';
  if (isNewBest(climb, climbs)) return `${label} is your new highest grade at ${gymName}.`;
  const then = new Date(climb.date);
  const count = climbs.filter((other) => {
    const date = new Date(other.date);
    return (
      isTopped(other) &&
      other.gymId === climb.gymId &&
      other.grade.label === label &&
      date.getMonth() === then.getMonth() &&
      date.getFullYear() === then.getFullYear()
    );
  }).length;
  return `${ordinal(count)} ${label} at ${gymName} this month.`;
}
