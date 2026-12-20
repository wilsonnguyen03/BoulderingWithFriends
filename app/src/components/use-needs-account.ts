import { router } from 'expo-router';

import { useStore } from '@/data/store';

/** Runs something social, or asks a guest to sign up first. */
export function useNeedsAccount() {
  const { account } = useStore();
  return (action: () => void) => {
    if (account === 'member') action();
    else router.push('/sign-up');
  };
}
