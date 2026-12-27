import { randomUUID } from 'expo-crypto';

import { holdColors, type HoldColorId } from '@/theme';
import type { GradeStep } from './types';

/** Never repeats, even between phones, so saved climbs can be uploaded later under the same id. */
export const newId = () => randomUUID();

export const MIN_STEPS = 2;
export const MAX_STEPS = 14;

const colourStep = (colorId: HoldColorId): GradeStep => ({
  id: newId(),
  label: holdColors[colorId].name,
  colorId,
});
const labelStep = (label: string): GradeStep => ({ id: newId(), label });

/** Starting points only. Every gym edits its own copy. */
export const presets = {
  colours: {
    name: 'Colours',
    steps: () =>
      (['yellow', 'green', 'blue', 'red', 'purple', 'black', 'white'] as const).map(colourStep),
  },
  vGrades: {
    name: 'V grades',
    steps: () => Array.from({ length: 11 }, (_, i) => labelStep(`V${i}`)),
  },
  font: {
    name: 'Font grades',
    steps: () =>
      ['4', '5', '5+', '6A', '6B', '6C', '7A', '7B', '7C', '8A'].map(labelStep),
  },
  numbers: {
    name: 'Numbers',
    steps: () => Array.from({ length: 8 }, (_, i) => labelStep(`${i + 1}`)),
  },
};

/** 0 for a gym's easiest grade, 1 for its hardest. Drives the hold's shape. */
export const difficultyAt = (index: number, count: number) =>
  count < 2 ? 0 : Math.min(1, Math.max(0, index / (count - 1)));
