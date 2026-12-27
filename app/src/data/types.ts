import type { HoldShape } from '@/components/hold-shape';
import type { HoldColorId, RockId } from '@/theme';
import type { ClimbStyle, Feel } from './details';

/** One rung of a place's grading. Each place orders its own steps, easiest first. */
export type GradeStep = {
  id: string;
  label: string;
  /** Set when the gym shows this grade as a colour. */
  colorId?: HoldColorId;
};

/** Anywhere you climb: a gym, or an outdoor area when `rock` is set. */
export type Gym = {
  id: string;
  name: string;
  steps: GradeStep[];
  /** True when a blue-graded climb is set on blue holds, so there is no second colour to ask for. */
  holdsMatchGrade: boolean;
  rock?: RockId;
};

/** `project` is a climb that has not gone yet. The app calls it "Not yet", never a fail. */
export type Result = 'flash' | 'sent' | 'project';

export const cheers = { allez: 'Allez!', fist: 'Fist bump', chalk: 'Chalk up' } as const;
export type CheerId = keyof typeof cheers;

export type Climb = {
  id: string;
  personId: string;
  /** When it was logged, or sent if it took more than one visit. */
  date: number;
  /** How it stood as a "Not yet", kept once it is sent so the send can be undone. */
  notYet?: { date: number; attempts: number };
  gymId: string;
  /** Copied at log time, so editing a gym's grades never rewrites old climbs. */
  grade: GradeStep & { difficulty: number };
  /** Route colour indoors, rock type outdoors. */
  holdColor: HoldColorId;
  shape: HoldShape;
  attempts: number;
  result: Result;
  /** Climbed without feet. Can go with any result. */
  campus: boolean;
  styles: ClimbStyle[];
  /** How hard it felt for its grade. Unset when not answered. */
  feel?: Feel;
  caption?: string;
  hasPhoto: boolean;
  /** Private climbs only ever appear on your own wall. */
  shared: boolean;
  cheers: Record<CheerId, number>;
  myCheers: CheerId[];
};

export type Person = {
  id: string;
  name: string;
  /** Unique username. Missing until someone has an account. */
  handle?: string;
  color: HoldColorId;
  family: HoldShape['family'];
  bio: string;
};
