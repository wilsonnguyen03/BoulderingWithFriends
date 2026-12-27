import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';

import { CannotOpen } from '@/components/storage-trouble';
import { newId, presets } from './grades';
import { changedRows, fromRows, type Saved } from './saved';
import { ME, sampleClimbs, sampleFollowing, sampleGyms, samplePeople } from './sample';
import { eraseRows, readRows, writeRows } from './storage';
import type { CheerId, Climb, Gym, Person } from './types';

type NewClimb = Omit<Climb, 'id' | 'date' | 'personId' | 'cheers' | 'myCheers'>;

/** `none` has not chosen yet, `guest` climbs without an account. */
export type Account = 'none' | 'guest' | 'member';

type ClimbChange = Partial<
  Pick<
    Climb,
    | 'styles'
    | 'feel'
    | 'caption'
    | 'attempts'
    | 'grade'
    | 'holdColor'
    | 'shape'
    | 'result'
    | 'campus'
  >
>;

type Store = {
  account: Account;
  /** True once the first-time questions are done. Opens the rest of the app. */
  setUp: boolean;
  finishSetup: () => void;
  continueAsGuest: () => void;
  /** Placeholders until accounts are real. Signing up starts an empty wall. */
  signUp: () => void;
  /** Opens the sample climber's wall, keeping anything already logged as a guest. */
  logIn: () => void;
  me: Person;
  updateMe: (change: Partial<Omit<Person, 'id'>>) => void;
  allClimbs: Climb[]; // everyone's, newest first
  climbs: Climb[]; // mine
  people: Person[];
  following: string[];
  toggleFollow: (personId: string) => void;
  toggleCheer: (climbId: string, cheer: CheerId) => void;
  gyms: Gym[];
  currentGym: Gym;
  /** The last sharing choice, so nobody has to make it again for every climb. */
  sharing: boolean;
  setSharing: (on: boolean) => void;
  /** Climbs posted since the app opened. Decides when celebrations switch to the quick version. */
  posted: { flash: number; sent: number; project: number };
  setCurrentGym: (id: string) => void;
  addClimb: (climb: NewClimb) => string;
  updateClimb: (id: string, change: ClimbChange) => void;
  deleteClimb: (id: string) => void;
  /** Turns a "Not yet" into a send, and counts it as climbed today. */
  finishClimb: (id: string, attempts: number) => void;
  /** Puts a finished climb back to "Not yet", on its old day with its old tries. */
  undoFinish: (id: string) => void;
  updateGym: (id: string, change: Partial<Omit<Gym, 'id'>>) => void;
  addGym: () => string;
  /** True while the latest changes are only in memory. */
  saveFailed: boolean;
  retrySave: () => void;
  /** Erases everything on this phone and goes back to the first-time screens. */
  startOver: () => void;
};

const [sampleMe, ...others] = samplePeople;
const newcomer: Person = { id: ME, name: '', color: 'orange', family: 'jug', bio: '' };

const StoreContext = createContext<Store | null>(null);

const newestFirst = (a: Climb, b: Climb) => b.date - a.date;

function open(): Saved | null {
  try {
    return fromRows(readRows());
  } catch (error) {
    console.warn('Could not read the saved climbs', error);
    return null;
  }
}

/** Reads this phone's climbs before anything is drawn, so the wall never flashes up empty. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState(open);
  if (!saved) return <CannotOpen onRetry={() => setSaved(open())} />;
  return <OpenStore saved={saved}>{children}</OpenStore>;
}

/** Other people are still samples, so only what they were sent from this phone is restored. */
function friendsClimbs(cheered: Record<string, CheerId[]> = {}) {
  return sampleClimbs(Date.now())
    .filter((climb) => climb.personId !== ME)
    .map((climb) => {
      const myCheers = cheered[climb.id] ?? [];
      const counts = { ...climb.cheers };
      myCheers.forEach((cheer) => (counts[cheer] += 1));
      return { ...climb, myCheers, cheers: counts };
    });
}

function OpenStore({ saved, children }: { saved: Saved; children: ReactNode }) {
  const { profile } = saved;
  const [allClimbs, setClimbs] = useState(() =>
    [...saved.climbs, ...friendsClimbs(profile?.cheered)].sort(newestFirst),
  );
  const [account, setAccount] = useState<Account>(() => {
    // Closing the app between making an account and picking a username leaves a guest.
    if (profile?.account === 'member' && !profile.me.handle) return 'guest';
    return profile?.account ?? 'none';
  });
  const [setUp, setSetUp] = useState(profile !== undefined);
  const [me, setMe] = useState(profile?.me ?? newcomer);
  const [following, setFollowing] = useState<string[]>(profile?.following ?? []);
  const [gyms, setGyms] = useState(saved.gyms ?? sampleGyms);
  const [currentGymId, setCurrentGym] = useState(profile?.currentGymId ?? sampleGyms[0].id);
  const [sharing, setSharing] = useState(profile?.sharing ?? false);
  const [posted, setPosted] = useState({ flash: 0, sent: 0, project: 0 });

  const onPhone = useRef(saved); // What is known to be written down.
  const [saveFailed, setSaveFailed] = useState(false);
  const save = () => {
    const now: Saved = {
      profile:
        setUp && account !== 'none'
          ? {
              account,
              me,
              following,
              sharing,
              currentGymId,
              cheered: Object.fromEntries(
                allClimbs
                  .filter((climb) => climb.personId !== ME && climb.myCheers.length > 0)
                  .map((climb) => [climb.id, climb.myCheers]),
              ),
            }
          : undefined,
      gyms,
      climbs: allClimbs.filter((climb) => climb.personId === ME),
    };
    try {
      const changes = changedRows(onPhone.current, now);
      if (changes.size > 0) writeRows(changes);
      onPhone.current = now;
      setSaveFailed(false);
    } catch (error) {
      // `onPhone` stays as it was, so the next save tries these changes again.
      console.warn('Could not save', error);
      setSaveFailed(true);
    }
  };
  // Writing to the phone is the external system this effect syncs. The only state it sets is whether
  // that write worked, which is not known until it has been tried.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(save, [account, setUp, me, following, sharing, currentGymId, gyms, allClimbs]);

  const store: Store = {
    account,
    setUp,
    finishSetup: () => setSetUp(true),
    continueAsGuest: () => setAccount('guest'),
    signUp: () => setAccount('member'),
    logIn: () => {
      if (account === 'member') return; // A second tap must not add the sample climbs twice.
      const samples = sampleClimbs(Date.now()).filter((climb) => climb.personId === ME);
      setClimbs((all) => [...all, ...samples].sort(newestFirst));
      setMe(sampleMe);
      setFollowing(sampleFollowing);
      setAccount('member');
      setSetUp(true);
    },
    me,
    updateMe: (change) => setMe((before) => ({ ...before, ...change })),
    allClimbs,
    climbs: allClimbs.filter((climb) => climb.personId === ME),
    people: [me, ...others],
    following,
    toggleFollow: (personId) =>
      setFollowing((all) =>
        all.includes(personId) ? all.filter((id) => id !== personId) : [...all, personId],
      ),
    toggleCheer: (climbId, cheer) =>
      setClimbs((all) =>
        all.map((climb) => {
          if (climb.id !== climbId) return climb;
          const on = climb.myCheers.includes(cheer);
          return {
            ...climb,
            myCheers: on ? climb.myCheers.filter((id) => id !== cheer) : [...climb.myCheers, cheer],
            cheers: { ...climb.cheers, [cheer]: climb.cheers[cheer] + (on ? -1 : 1) },
          };
        }),
      ),
    gyms,
    currentGym: gyms.find((gym) => gym.id === currentGymId) ?? gyms[0],
    sharing,
    setSharing,
    posted,
    setCurrentGym,
    addClimb: (climb) => {
      const id = newId();
      const full: Climb = {
        ...climb,
        id,
        personId: ME,
        date: Date.now(),
        cheers: { allez: 0, fist: 0, chalk: 0 },
        myCheers: [],
      };
      setClimbs((all) => [full, ...all]);
      setPosted((counts) => ({ ...counts, [climb.result]: counts[climb.result] + 1 }));
      return id;
    },
    updateClimb: (id, change) =>
      setClimbs((all) =>
        all.map((climb) =>
          climb.id === id && climb.personId === ME ? { ...climb, ...change } : climb,
        ),
      ),
    deleteClimb: (id) =>
      setClimbs((all) => all.filter((climb) => climb.id !== id || climb.personId !== ME)),
    finishClimb: (id, attempts) => {
      const climb = allClimbs.find((other) => other.id === id);
      if (!climb || climb.personId !== ME || climb.result !== 'project') return;
      const sent: Climb = {
        ...climb,
        result: 'sent',
        attempts,
        notYet: { date: climb.date, attempts: climb.attempts },
        date: Date.now(),
      };
      setClimbs((all) => [sent, ...all.filter((other) => other.id !== id)]);
      setPosted((counts) => ({ ...counts, sent: counts.sent + 1 }));
    },
    undoFinish: (id) => {
      const climb = allClimbs.find((other) => other.id === id);
      if (!climb?.notYet || climb.personId !== ME) return;
      const { notYet, ...rest } = climb;
      const back: Climb = { ...rest, ...notYet, result: 'project' };
      setClimbs((all) =>
        [back, ...all.filter((other) => other.id !== id)].sort(newestFirst),
      );
      setPosted((counts) => ({ ...counts, sent: Math.max(0, counts.sent - 1) }));
    },
    updateGym: (id, change) =>
      setGyms((all) => all.map((gym) => (gym.id === id ? { ...gym, ...change } : gym))),
    addGym: () => {
      const id = newId();
      setGyms((all) => [
        ...all,
        { id, name: 'New place', steps: presets.colours.steps(), holdsMatchGrade: true },
      ]);
      return id;
    },
    saveFailed,
    retrySave: save,
    startOver: () => {
      try {
        eraseRows();
      } catch (error) {
        console.warn('Could not erase', error);
        setSaveFailed(true);
        return;
      }
      onPhone.current = { climbs: [] };
      setClimbs(friendsClimbs());
      setAccount('none');
      setSetUp(false);
      setMe(newcomer);
      setFollowing([]);
      setGyms(sampleGyms);
      setCurrentGym(sampleGyms[0].id);
      setSharing(false);
      setPosted({ flash: 0, sent: 0, project: 0 });
    },
  };

  return <StoreContext value={store}>{children}</StoreContext>;
}

export function useStore() {
  const store = use(StoreContext);
  if (!store) throw new Error('useStore must be used inside StoreProvider');
  return store;
}
