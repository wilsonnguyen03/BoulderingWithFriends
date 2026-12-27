import { pickShape } from '@/components/hold-shape';
import type { HoldColorId } from '@/theme';
import type { Details } from './details';
import { difficultyAt, presets } from './grades';
import type { CheerId, Climb, Gym, Person, Result } from './types';

export const ME = 'mika';

// Invented places. Grade orders are placeholders, not any real gym's grading.
export const sampleGyms: Gym[] = [
  { id: 'banana', name: 'Banana Slab', steps: presets.colours.steps(), holdsMatchGrade: true },
  { id: 'tinshed', name: 'The Tin Shed', steps: presets.colours.steps(), holdsMatchGrade: false },
  { id: 'ceiling', name: 'Low Ceiling', steps: presets.vGrades.steps(), holdsMatchGrade: false },
  {
    id: 'gully',
    name: 'Dusty Gully',
    steps: presets.vGrades.steps(),
    holdsMatchGrade: false,
    rock: 'sandstone',
  },
];

export const samplePeople: Person[] = [
  { id: ME, name: 'Mika', handle: 'mika', color: 'orange', family: 'ear', bio: 'Slab apologist.' },
  { id: 'jun', name: 'Jun', handle: 'jun', color: 'blue', family: 'jug', bio: 'Here for the post-climb dumplings.' },
  { id: 'tess', name: 'Tess', handle: 'tess', color: 'pink', family: 'horn', bio: 'Will flash your project. Sorry.' },
  { id: 'omar', name: 'Omar', handle: 'omar', color: 'green', family: 'wedge', bio: 'Rock over plastic.' },
  { id: 'priya', name: 'Priya', handle: 'priya', color: 'purple', family: 'pocket', bio: 'Strong fingers, weak excuses.' },
  { id: 'lachie', name: 'Lachie', handle: 'lachie', color: 'yellow', family: 'jug', bio: 'Professional faller.' },
];

export const sampleFollowing = ['jun', 'tess', 'omar'];

type Row = [
  person: string,
  hoursAgo: number,
  gym: number,
  step: number,
  attempts: number,
  result: Result,
  color?: HoldColorId,
  caption?: string,
];

const D = 24;
const rows: Row[] = [
  [ME, 1, 0, 2, 1, 'flash'],
  [ME, 1.5, 0, 3, 4, 'sent', undefined, 'Sunday slab. Calves are soup.'],
  [ME, 2, 0, 5, 7, 'project', undefined, 'One move. ONE move.'],
  [ME, 1 * D, 3, 3, 3, 'sent', undefined, 'Sun-warm rock and a dodgy landing.'],
  [ME, 1 * D + 1, 3, 2, 1, 'flash'],
  [ME, 1 * D + 2, 3, 5, 8, 'project', undefined, 'That top-out is a lie.'],
  [ME, 3 * D, 0, 4, 6, 'sent', undefined, 'Finally trusted the left foot.'],
  [ME, 3 * D, 0, 3, 1, 'flash'],
  [ME, 5 * D, 2, 4, 1, 'flash', 'pink'],
  [ME, 5 * D, 2, 5, 7, 'sent', 'black', 'Heel hook or go home.'],
  [ME, 9 * D, 0, 4, 4, 'sent'],
  [ME, 11 * D, 0, 2, 1, 'flash'],
  [ME, 12 * D, 0, 3, 3, 'sent'],
  [ME, 16 * D, 1, 3, 5, 'sent', 'orange'],
  [ME, 24 * D, 0, 3, 8, 'sent', undefined, 'Skin: gone. Worth it.'],
  [ME, 27 * D, 0, 2, 2, 'sent'],
  [ME, 27 * D, 0, 2, 1, 'flash'],
  [ME, 31 * D, 1, 2, 1, 'flash', 'white'],
  [ME, 33 * D, 0, 3, 5, 'sent'],
  [ME, 38 * D, 2, 3, 2, 'sent', 'green'],
  [ME, 41 * D, 3, 1, 1, 'flash'],
  [ME, 45 * D, 0, 2, 4, 'sent'],
  [ME, 52 * D, 0, 1, 2, 'sent'],
  [ME, 58 * D, 0, 2, 6, 'sent'],
  [ME, 63 * D, 1, 1, 1, 'flash', 'pink'],
  [ME, 72 * D, 0, 0, 1, 'flash'],

  ['tess', 0.6, 2, 6, 1, 'flash', 'green', 'Warm-up went well.'],
  ['omar', 1.2, 3, 4, 11, 'sent', undefined, 'Third weekend on this boulder. We are friends now.'],
  ['jun', 1.8, 0, 3, 5, 'sent', undefined, 'Cut loose, squealed, held it.'],
  ['tess', 1 * D + 4, 0, 5, 2, 'sent'],
  ['jun', 2 * D, 1, 4, 14, 'project', 'grey', 'Send help. Or beta.'],
  ['omar', 4 * D, 3, 2, 1, 'flash', undefined, 'Nobody else out here. Perfect.'],
  ['tess', 6 * D, 2, 7, 9, 'sent', 'purple', 'New hardest. Screamed the car park down.'],
  ['jun', 8 * D, 0, 2, 1, 'flash'],
  ['omar', 13 * D, 3, 5, 20, 'project'],
  ['priya', 5, 1, 5, 3, 'sent', 'red', 'Tiny crimps, big feelings.'],
  ['priya', 3 * D, 2, 6, 6, 'sent', 'yellow'],
  ['lachie', 10, 0, 1, 12, 'sent', undefined, 'Fell off a jug. Twice.'],
  ['lachie', 2 * D + 5, 0, 2, 9, 'project', undefined, 'Gravity: 9, me: 0.'],
];

// The rest of the year, so the recap has something to look back on. Some months are busier,
// and grades creep up without passing the hardest climbs in the hand-written rows above.
const perMonth = [3, 6, 9, 7, 4, 10, 8, 13, 6]; // 12 months ago to 3 months ago, roughly
perMonth.forEach((count, month) => {
  for (let i = 0; i < count; i++) {
    const n = month * 7 + i * 5;
    const gym = [0, 0, 1, 0, 2, 0, 3][n % 7];
    const step = Math.min(3, Math.floor((month + (n % 5)) / 3));
    const attempts = n % 4 === 0 ? 1 : 2 + (n % 7);
    const color = (['blue', 'pink', 'green', 'orange', 'white', 'black'] as const)[n % 6];
    rows.push([
      ME,
      (340 - month * 30 - Math.floor((i * 27) / count)) * D,
      gym,
      step,
      attempts,
      attempts === 1 ? 'flash' : n % 11 === 0 ? 'project' : 'sent',
      gym === 1 || gym === 2 ? color : undefined,
    ]);
  }
});

/** Rows climbed without feet: Mika's V4 flash, a Black project, Tess's V6. */
const CAMPUS_ROWS = [2, 8, 26];

/** Extra details, by row. Most climbs have none, as most people will skip them. */
const DETAIL_ROWS: Record<number, Details> = {
  1: { styles: ['slab', 'balance'], feel: 'right' },
  2: { styles: ['dyno', 'overhang'], feel: 'harder' },
  5: { styles: ['slopers'], feel: 'harder' },
  6: { styles: ['slab'], feel: 'right' },
  9: { styles: ['overhang', 'compression'] },
  26: { styles: ['dyno', 'overhang'], feel: 'easier' },
  27: { styles: ['crimps', 'pumpy'], feel: 'harder' },
  28: { styles: ['overhang'] },
  30: { styles: ['pinches', 'compression'], feel: 'harder' },
  35: { styles: ['crimps'], feel: 'right' },
};

const HOUR = 60 * 60 * 1000;
const some = (seed: number, most: number) => Math.floor(((seed * 37) % 11) / 11 * most);

export function sampleClimbs(now: number): Climb[] {
  return rows
    .map(([personId, hoursAgo, gymIndex, stepIndex, attempts, result, color, caption], i): Climb => {
      const gym = sampleGyms[gymIndex];
      const step = gym.steps[stepIndex];
      const difficulty = difficultyAt(stepIndex, gym.steps.length);
      const cheers: Record<CheerId, number> = { allez: some(i + 3, 8), fist: some(i + 5, 5), chalk: some(i + 8, 4) };
      return {
        id: `sample-${i}`,
        personId,
        date: now - hoursAgo * HOUR,
        gymId: gym.id,
        grade: { ...step, difficulty },
        holdColor: color ?? gym.rock ?? step.colorId ?? 'grey',
        shape: pickShape(difficulty, i * 13 + 5),
        attempts,
        result,
        campus: CAMPUS_ROWS.includes(i),
        styles: DETAIL_ROWS[i]?.styles ?? [],
        feel: DETAIL_ROWS[i]?.feel,
        caption,
        hasPhoto: i % 4 === 3 || (personId !== ME && i % 2 === 0),
        shared: personId !== ME || caption !== undefined,
        cheers,
        myCheers: [],
      };
    })
    .sort((a, b) => b.date - a.date);
}
