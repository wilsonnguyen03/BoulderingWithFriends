import type { Climb } from './types';

export type Outcome = Pick<Climb, 'result' | 'attempts'>;
const MOST_TRIES = 999;

// A send in one go is a flash, so the result and the number of tries keep each other honest.

export function withResult({ attempts }: Outcome, result: Outcome['result']): Outcome {
  if (result === 'flash') return { result, attempts: 1 };
  return { result, attempts: result === 'sent' ? Math.max(2, attempts) : attempts };
}

export function withAttempts({ result }: Outcome, wanted: number, least = 1): Outcome {
  const attempts = Math.min(MOST_TRIES, Math.max(least, wanted));
  if (result === 'project') return { result, attempts };
  return { result: attempts === 1 ? 'flash' : 'sent', attempts };
}
