const POINTS = 16;

/**
 * Outlines as distances from the centre at 16 angles, clockwise from the right.
 * `from` and `to` say how hard a climb can be and still use the shape. The ranges overlap
 * on purpose: hard climbs lean towards small holds, but a big blank sloper is hard too.
 */
const families = {
  jug: { from: 0, to: 0.45, r: [0.95, 0.98, 0.95, 0.85, 0.8, 0.85, 0.95, 1, 0.98, 0.95, 0.9, 0.72, 0.6, 0.7, 0.88, 0.94] },
  ear: { from: 0, to: 0.6, r: [0.9, 0.95, 0.85, 0.7, 0.6, 0.42, 0.42, 0.62, 0.9, 1, 0.95, 0.8, 0.72, 0.7, 0.75, 0.85] },
  horn: { from: 0, to: 0.65, r: [0.6, 0.7, 0.8, 0.86, 0.84, 0.75, 0.7, 0.62, 0.55, 0.6, 0.65, 0.68, 0.74, 0.95, 1.06, 0.78] },
  wedge: { from: 0.1, to: 0.8, r: [0.62, 0.85, 0.92, 0.62, 0.55, 0.62, 0.92, 0.85, 0.6, 0.55, 0.6, 0.78, 0.98, 0.76, 0.6, 0.55] },
  sloper: { from: 0.15, to: 1, r: [1, 0.9, 0.64, 0.52, 0.48, 0.52, 0.66, 0.9, 1, 0.95, 0.85, 0.78, 0.75, 0.78, 0.85, 0.95] },
  pocket: { from: 0.2, to: 0.95, r: [0.82, 0.86, 0.9, 0.82, 0.78, 0.82, 0.9, 0.86, 0.8, 0.84, 0.9, 0.84, 0.8, 0.84, 0.92, 0.86] },
  pinch: { from: 0.25, to: 1, r: [0.5, 0.55, 0.72, 0.92, 1, 0.92, 0.72, 0.55, 0.5, 0.55, 0.75, 0.95, 0.98, 0.9, 0.72, 0.55] },
  edge: { from: 0.35, to: 1, r: [1, 0.78, 0.58, 0.48, 0.46, 0.5, 0.55, 0.7, 0.78, 0.62, 0.5, 0.46, 0.5, 0.6, 0.78, 0.98] },
  crimp: { from: 0.55, to: 1, r: [0.95, 0.6, 0.38, 0.3, 0.28, 0.3, 0.4, 0.65, 0.9, 0.55, 0.36, 0.28, 0.26, 0.29, 0.36, 0.6] },
} as const;

type Family = keyof typeof families;
export type HoldShape = { family: Family; seed: number };
/** Sixteen radii, ready to draw or to blend into another outline. */
export type Outline = number[];

/** Repeatable noise from 0 to 1, so a hold looks the same every time it is drawn. */
export const noise = (seed: number, i: number) => {
  const v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

export function pickShape(difficulty: number, seed: number, avoid: Family[] = []): HoldShape {
  const fits = (Object.keys(families) as Family[]).filter(
    (family) => difficulty >= families[family].from && difficulty <= families[family].to,
  );
  // Long scales can run out of new kinds, so forget the oldest ones first.
  let recent = avoid;
  let options = fits.filter((family) => !recent.includes(family));
  while (options.length === 0) {
    recent = recent.slice(1);
    options = fits.filter((family) => !recent.includes(family));
  }
  return { family: options[Math.floor(noise(seed, 1) * options.length)], seed };
}

/** One shape per grade in a scale, avoiding any kind used in the three grades before it. */
export function scaleShapes(count: number, seed: number): HoldShape[] {
  const shapes: HoldShape[] = [];
  for (let i = 0; i < count; i++) {
    const recent = shapes.slice(-3).map((shape) => shape.family);
    shapes.push(pickShape(count < 2 ? 0 : i / (count - 1), seed + i * 7, recent));
  }
  return shapes;
}

export function outlineOf({ family, seed }: HoldShape, difficulty: number, rock: boolean): Outline {
  const roughness = rock ? 0.26 : 0.1;
  // Harder holds trend smaller, with enough luck in it that size alone never gives the grade away.
  const size = (family === 'sloper' ? 1 : 1 - 0.16 * difficulty) * (0.88 + 0.12 * noise(seed, 40));
  return families[family].r.map((r, i) => r * size * (1 + (noise(seed, i + 2) - 0.5) * roughness));
}

export function blend(a: Outline, b: Outline, k: number): Outline {
  'worklet';
  return a.map((r, i) => r + (b[i] - r) * k);
}

/**
 * Closed outline in a 100x100 box. Plastic is smooth; rock keeps its corners.
 * Runs on the UI thread while the hold is squeezed.
 */
export function holdPath(outline: Outline, rock: boolean, offsetY = 0, scale = 1) {
  'worklet';
  const tension = rock ? 0.03 : 1 / 6;
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < POINTS; i++) {
    const angle = (i / POINTS) * Math.PI * 2;
    xs.push(50 + Math.cos(angle) * outline[i] * 44 * scale);
    ys.push(48 + offsetY + Math.sin(angle) * outline[i] * 44 * scale);
  }
  const n = (v: number) => Math.round(v * 10) / 10;
  let path = `M${n(xs[0])} ${n(ys[0])}`;
  for (let i = 0; i < POINTS; i++) {
    const p0 = (i + POINTS - 1) % POINTS;
    const p2 = (i + 1) % POINTS;
    const p3 = (i + 2) % POINTS;
    path +=
      `C${n(xs[i] + (xs[p2] - xs[p0]) * tension)} ${n(ys[i] + (ys[p2] - ys[p0]) * tension)}` +
      ` ${n(xs[p2] - (xs[p3] - xs[i]) * tension)} ${n(ys[p2] - (ys[p3] - ys[i]) * tension)}` +
      ` ${n(xs[p2])} ${n(ys[p2])}`;
  }
  return path + 'Z';
}

/** Half-sizes through the centre, as a fraction of the box. */
export const extentOf = (outline: Outline) => ({
  rx: Math.min(outline[0], outline[8]),
  up: outline[12],
  down: outline[4],
});

export function seedFrom(id: string) {
  let hash = 7;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) % 9973;
  return hash % 100;
}
