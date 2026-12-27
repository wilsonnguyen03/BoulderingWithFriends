/** A damped spring as a function of time, so skipping is just jumping the clock to the end. */
export function ring(t: number, decay: number, speed: number) {
  'worklet';
  return t <= 0 ? 0 : Math.exp(-decay * t) * Math.sin(speed * t);
}

export function easeOut(x: number) {
  'worklet';
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
}

export function easeInOut(x: number) {
  'worklet';
  const k = Math.min(1, Math.max(0, x));
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
}
