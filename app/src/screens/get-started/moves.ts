import { easeInOut, easeOut, ring } from '@/components/motion';

/**
 * How the climber gets from one hold to the next. `seconds` is when the next hold is caught,
 * `dx` and `dy` how far away it is in screens. Up is negative.
 */
export const moves = {
  reach: { name: 'Reach', seconds: 0.95, dx: 0.3, dy: -0.75 },
  dyno: { name: 'Dyno!', seconds: 0.9, dx: 0.12, dy: -1.6 },
  traverse: { name: 'Traverse', seconds: 1.05, dx: 1.15, dy: -0.08 },
  swing: { name: 'Swing', seconds: 1.05, dx: -1.05, dy: -0.45 },
  rockover: { name: 'Rock over', seconds: 0.95, dx: 0.5, dy: -0.7 },
  mantle: { name: 'Mantle', seconds: 1, dx: 0, dy: -0.7 },
  downclimb: { name: 'Climb down', seconds: 0.85, dx: 0, dy: 0 },
} as const;
export type Move = keyof typeof moves;

/** Seconds for the question to clear out of the way, and for the body to stop swinging. */
export const CLEAR = 0.16;
export const SETTLE = 0.6;

export type Leg = { to: number; from: number; move: Move; x0: number; y0: number; x1: number; y1: number };

/** Where the climber is, `t` seconds into a move. Runs on the UI thread. */
export function poseAt({ move, x0, y0, x1, y1 }: Leg, t: number) {
  'worklet';
  const { seconds } = moves[move];
  const u = Math.min(1, t / seconds);
  let k = easeInOut(u);
  let sideways = 0;
  let drop = 0;
  let tilt = 0;
  let scale = 1;
  let air = 0; // 0 on the wall, 1 flying.

  if (move === 'reach') {
    // Hand over hand: two pulls, shifting weight between them.
    k = u < 0.5 ? easeInOut(u * 2) * 0.45 : 0.45 + easeInOut(u * 2 - 1) * 0.55;
    sideways = Math.sin(u * Math.PI * 2) * 16;
    tilt = Math.sin(u * Math.PI * 2) * 2.5;
  } else if (move === 'dyno') {
    // Sink down, then go.
    const sink = easeInOut(u / 0.32);
    const fly = Math.max(0, (u - 0.32) / 0.68);
    k = 1 - Math.pow(1 - fly, 2.2);
    drop = 46 * sink * Math.pow(1 - fly, 2);
    air = Math.sqrt(Math.sin(Math.min(1, fly) * Math.PI));
    scale = 1 + 0.03 * sink * (1 - fly) - 0.1 * air;
  } else if (move === 'traverse') {
    // Three shuffles along the wall.
    const part = Math.min(2.999, u * 3);
    k = (Math.floor(part) + easeInOut(part % 1)) / 3;
    if (u >= 1) k = 1;
    drop = -12 * Math.abs(Math.sin(u * Math.PI * 3));
    tilt = 3 * Math.sin(u * Math.PI * 3);
  } else if (move === 'swing') {
    // Feet cut loose: a pendulum, lowest in the middle.
    tilt = 12 * Math.sin(u * Math.PI * 2);
    drop = 70 * Math.sin(u * Math.PI);
  } else if (move === 'rockover') {
    // Lean over one foot slowly, then stand up on it.
    k = u < 0.55 ? 0.22 * easeInOut(u / 0.55) : 0.22 + 0.78 * easeOut((u - 0.55) / 0.45);
    tilt = 9 * Math.sin(u * Math.PI);
  } else if (move === 'mantle') {
    k = u < 0.5 ? 0.35 * easeInOut(u * 2) : 0.35 + 0.65 * easeInOut(u * 2 - 1);
    scale = 1 + 0.05 * Math.sin(u * Math.PI);
  }

  // Body weight comes onto the new hold.
  const after = t - seconds;
  const power = move === 'dyno' ? 2 : move === 'mantle' ? 0.4 : 1;
  drop += ring(after, 6, 14) * 16 * power;
  tilt += ring(after, 5, 11) * (move === 'swing' ? 5 : 1.5 * power);
  return { x: x0 + (x1 - x0) * k + sideways, y: y0 + (y1 - y0) * k + drop, tilt, scale, air };
}
