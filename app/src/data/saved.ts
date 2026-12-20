import type { CheerId, Climb, Gym, Person } from './types';

/** Who this phone belongs to, and the choices that go with them. */
export type SavedProfile = {
  account: 'guest' | 'member';
  me: Person;
  following: string[];
  sharing: boolean;
  currentGymId: string;
  /** Cheers given to other people's climbs, by climb. */
  cheered: Record<string, CheerId[]>;
};

/** Everything kept on the phone. Other people's climbs are not. */
export type Saved = {
  /** Missing until the first-time questions are done, so closing the app halfway starts them again. */
  profile?: SavedProfile;
  gyms?: Gym[];
  climbs: Climb[];
};

const CLIMB = 'climb/';

/** A damaged row is skipped, not deleted, and never stops the rest from loading. */
function parse<T>(row: string | undefined, looksRight: (value: T) => boolean): T | undefined {
  if (row === undefined) return undefined;
  try {
    const value = JSON.parse(row) as T;
    return looksRight(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export function fromRows(rows: Map<string, string>): Saved {
  const climbs = [...rows]
    .filter(([key]) => key.startsWith(CLIMB))
    .map(([key, row]) =>
      parse<Climb>(
        row,
        (climb) =>
          CLIMB + climb.id === key &&
          Number.isFinite(climb.date) &&
          typeof climb.grade.label === 'string' &&
          typeof climb.shape.seed === 'number',
      ),
    )
    .filter((climb) => climb !== undefined)
    .sort((a, b) => b.date - a.date);
  return {
    profile: parse<SavedProfile>(
      rows.get('profile'),
      (profile) => typeof profile.me.name === 'string' && Array.isArray(profile.following),
    ),
    gyms: parse<Gym[]>(
      rows.get('gyms'),
      (gyms) => gyms.length > 0 && gyms.every((gym) => gym.steps.length > 0),
    ),
    climbs,
  };
}

/** Only the rows that differ, so saving one climb never rewrites the others. */
export function changedRows(before: Saved, after: Saved): Map<string, string | null> {
  const changes = new Map<string, string | null>();
  for (const key of ['profile', 'gyms'] as const) {
    const was = JSON.stringify(before[key]);
    const now = JSON.stringify(after[key]);
    if (was !== now) changes.set(key, now ?? null);
  }
  // A climb is replaced whenever it changes, never altered in place, so comparing objects is enough.
  const old = new Map(before.climbs.map((climb) => [climb.id, climb]));
  for (const climb of after.climbs) {
    if (old.get(climb.id) !== climb) changes.set(CLIMB + climb.id, JSON.stringify(climb));
    old.delete(climb.id);
  }
  for (const id of old.keys()) changes.set(CLIMB + id, null);
  return changes;
}
