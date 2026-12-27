import type { Climb } from './types';

/** A climb with ordinary values, for tests to change. */
export const climb = (change: Partial<Climb> = {}): Climb => ({
  id: 'a',
  personId: 'me',
  date: new Date(2026, 4, 10, 12).getTime(),
  gymId: 'gym',
  grade: { id: 'v3', label: 'V3', difficulty: 0.3 },
  holdColor: 'blue',
  shape: { family: 'jug', seed: 1 },
  attempts: 2,
  result: 'sent',
  campus: false,
  styles: [],
  hasPhoto: false,
  shared: false,
  cheers: { allez: 0, fist: 0, chalk: 0 },
  myCheers: [],
  ...change,
});
