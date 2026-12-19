const POINTS = 12;

/** Half-width and half-height of the hold, from fat jug to mean little crimp. */
const stages = [
  { at: 0, rx: 0.96, ry: 0.88, bumps: [0, 0.03, -0.05, 0.02, 0.04, -0.03, 0, 0.05, -0.02, 0.03, -0.04, 0.02] },
  { at: 0.35, rx: 0.94, ry: 0.66, bumps: [0.02, -0.06, 0.04, 0.05, -0.04, 0.03, -0.02, 0.06, 0, -0.05, 0.06, -0.02] },
  { at: 0.7, rx: 0.86, ry: 0.45, bumps: [0.04, -0.12, 0.1, -0.03, 0.12, -0.08, 0.05, -0.1, 0.06, 0.04, -0.06, 0.08] },
  { at: 1, rx: 0.76, ry: 0.3, bumps: [0.08, -0.2, 0.16, -0.1, 0.2, -0.16, 0.06, -0.14, 0.12, -0.06, 0.16, -0.12] },
];

function segment(difficulty: number) {
  'worklet';
  const d = Math.min(1, Math.max(0, difficulty));
  let i = 0;
  while (i < stages.length - 2 && d > stages[i + 1].at) i++;
  const a = stages[i];
  const b = stages[i + 1];
  return { a, b, k: (d - a.at) / (b.at - a.at) };
}

export function holdExtent(difficulty: number) {
  'worklet';
  const { a, b, k } = segment(difficulty);
  return { rx: a.rx + (b.rx - a.rx) * k, ry: a.ry + (b.ry - a.ry) * k };
}

/**
 * Closed smooth outline in a 100x100 box. Runs on the UI thread while the hold is squeezed.
 * `seed` varies the outline so no two holds on the wall match.
 */
export function holdPath(difficulty: number, seed = 0, offsetY = 0) {
  'worklet';
  const { a, b, k } = segment(difficulty);
  const { rx, ry } = holdExtent(difficulty);
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < POINTS; i++) {
    const angle = (i / POINTS) * Math.PI * 2;
    const bump = a.bumps[i] + (b.bumps[i] - a.bumps[i]) * k;
    const r = 1 + bump + 0.05 * Math.sin(seed * 1.7 + i * 2.1);
    xs.push(50 + Math.cos(angle) * rx * r * 44);
    ys.push(48 + offsetY + Math.sin(angle) * ry * r * 44);
  }
  const n = (v: number) => Math.round(v * 10) / 10;
  let path = `M${n(xs[0])} ${n(ys[0])}`;
  for (let i = 0; i < POINTS; i++) {
    const p0 = (i + POINTS - 1) % POINTS;
    const p2 = (i + 1) % POINTS;
    const p3 = (i + 2) % POINTS;
    path +=
      `C${n(xs[i] + (xs[p2] - xs[p0]) / 6)} ${n(ys[i] + (ys[p2] - ys[p0]) / 6)}` +
      ` ${n(xs[p2] - (xs[p3] - xs[i]) / 6)} ${n(ys[p2] - (ys[p3] - ys[i]) / 6)}` +
      ` ${n(xs[p2])} ${n(ys[p2])}`;
  }
  return path + 'Z';
}

export function seedFrom(id: string) {
  let hash = 7;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) % 9973;
  return hash % 100;
}
