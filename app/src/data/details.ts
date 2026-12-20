import type { Climb } from './types';

/** What kind of climb it was. Any number can apply. */
export const climbStyles = {
  crimps: 'Crimps',
  slopers: 'Slopers',
  pinches: 'Pinches',
  pockets: 'Pockets',
  dyno: 'Dyno',
  slab: 'Slab',
  overhang: 'Overhang',
  compression: 'Compression',
  balance: 'Balance',
  pumpy: 'Pumpy',
} as const;
export type ClimbStyle = keyof typeof climbStyles;
export const climbStyleIds = Object.keys(climbStyles) as ClimbStyle[];

/** How hard it felt next to the grade it was given. */
export const feels = { easier: 'Easier', right: 'About right', harder: 'Harder' } as const;
export type Feel = keyof typeof feels;
export const feelIds = Object.keys(feels) as Feel[];

export const MESSAGE_LIMIT = 280;

export type Details = { styles: ClimbStyle[]; feel?: Feel };

export const countDetails = ({ styles, feel }: Details) => styles.length + (feel ? 1 : 0);

/** "Dyno, overhang. Felt harder than Black." Empty when nothing was added. */
export function describeDetails({ styles, feel, grade }: Pick<Climb, 'styles' | 'feel' | 'grade'>) {
  const list = climbStyleIds.filter((id) => styles.includes(id)).map((id) => climbStyles[id]);
  const kind = list.map((name, i) => (i === 0 ? name : name.toLowerCase())).join(', ');
  const felt =
    feel && (feel === 'right' ? `Felt like ${grade.label}` : `Felt ${feel} than ${grade.label}`);
  return [kind, felt]
    .filter(Boolean)
    .map((part) => `${part}.`)
    .join(' ');
}
