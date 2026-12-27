import { router } from 'expo-router';
import { useEffect, useState } from 'react';

/**
 * Leaves the sign-up screens. The first time round the rest of the app only opens once
 * `setUp` is true, so the move has to wait for that render: hence an effect.
 * `back` returns a guest who signed up later to whatever they were doing.
 */
export function useEnterApp() {
  const [exit, leave] = useState<'back' | 'home' | 'first climb' | null>(null);
  useEffect(() => {
    if (exit === null) return;
    if (exit === 'back' && router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
    if (exit === 'first climb') router.push('/log');
  }, [exit]);
  return leave;
}
