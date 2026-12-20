import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { holdColors, type HoldColorId } from '@/theme';
import { extentOf, holdPath, type HoldShape, type Outline } from './hold-shape';

type Props = { color: HoldColorId; shape: HoldShape; outline: Outline };

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/**
 * The surface of a hold. Every kind has its own, so grades look different by feel as well as
 * by outline. Drawn in the 100x100 box, and meant to sit inside the hold's clip path.
 */
export function HoldTexture({ color, shape, outline }: Props) {
  const { family, seed } = shape;
  const { rx, up, down } = extentOf(outline);
  // Dark holds have no room for a darker mark, so theirs are pale.
  const dark = color === 'black' || color === 'basalt';
  const mark = dark ? '#FFFFFF' : holdColors[color].side;
  const strong = dark ? 0.2 : 0.5;
  const soft = strong * 0.6;
  // Places on the hold, from -1 (left or top edge) to 1 (right or bottom edge).
  const x = (k: number) => 50 + k * rx * 44;
  const y = (k: number) => 48 + k * (k < 0 ? up : down) * 44;
  const line = { stroke: mark, strokeLinecap: 'round', fill: 'none' } as const;

  switch (family) {
    case 'jug': {
      // A deep scoop to wrap a whole hand into.
      const lip = y(-0.62);
      return (
        <>
          <Ellipse cx={50} cy={lip} rx={rx * 30} ry={up * 11} fill={mark} opacity={strong} />
          <Path
            d={`M${x(-0.66)} ${lip + 3}Q50 ${lip + up * 19} ${x(0.66)} ${lip + 3}`}
            stroke="#FFFFFF"
            strokeWidth={2.6}
            strokeLinecap="round"
            fill="none"
            opacity={dark ? 0.3 : 0.55}
          />
        </>
      );
    }
    case 'ear':
      // Rings that follow the edge, like wood grain.
      return (
        <>
          {[0.82, 0.62, 0.42].map((scale) => (
            <Path
              key={scale}
              d={holdPath(outline, false, 0, scale)}
              {...line}
              strokeWidth={2.4}
              opacity={soft}
            />
          ))}
        </>
      );
    case 'horn':
      // Grooves fanning down from the tip.
      return (
        <>
          {[-1.1, -0.55, 0, 0.55, 1.1].map((k) => (
            <Path
              key={k}
              d={`M${56 + k * 5} ${y(-0.8)}Q${52 + k * 9} 45 ${x(k)} ${y(1.1)}`}
              {...line}
              strokeWidth={3}
              opacity={soft}
            />
          ))}
        </>
      );
    case 'wedge':
      // Flat faces meeting at a ridge.
      return (
        <>
          <Path d={`M50 0L${x(0.15)} 52L110 104V0Z`} fill={mark} opacity={soft} />
          <Path d={`M${x(0.15)} 52L110 104H-10Z`} fill={mark} opacity={strong} />
        </>
      );
    case 'sloper':
      // Sandpaper: nothing to hold but friction.
      return (
        <G opacity={strong * 1.3}>
          {range(46).map((i) => (
            <Circle
              key={i}
              cx={8 + ((seed * 7 + i * 37) % 84)}
              cy={14 + ((seed * 5 + i * 53 + (i % 4) * 5) % 70)}
              r={1 + (i % 3) * 0.55}
              fill={mark}
            />
          ))}
        </G>
      );
    case 'pocket':
      // Two finger holes, and a dusting of small dimples below.
      return (
        <>
          {[
            [39, 28, 7.5, 6],
            [60, 27, 6.5, 5.5],
          ].map(([cx, cy, w, h]) => (
            <G key={cx}>
              <Ellipse cx={cx} cy={cy + 1.5} rx={w + 1.2} ry={h + 1} fill="#FFFFFF" opacity={0.3} />
              <Ellipse cx={cx} cy={cy} rx={w} ry={h} fill={holdColors[color].side} />
            </G>
          ))}
          {range(6).map((i) => (
            <Circle
              key={i}
              cx={24 + i * 10.5}
              cy={y(0.66) + ((seed + i * 3) % 5)}
              r={2.4}
              fill={mark}
              opacity={soft}
            />
          ))}
        </>
      );
    case 'pinch':
      // Ribs down both sides, where the thumb and fingers go.
      return (
        <>
          {[-0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72].map((k) => (
            <Path
              key={k}
              d={`M0 ${y(k) - 4}Q${x(-0.7)} ${y(k) - 3} ${x(-0.4)} ${y(k)}M100 ${y(k) - 4}Q${x(0.7)} ${y(k) - 3} ${x(0.4)} ${y(k)}`}
              {...line}
              strokeWidth={3.2}
              opacity={strong}
            />
          ))}
        </>
      );
    case 'edge':
      // Layers, like a stack of slate.
      return (
        <>
          {[-0.55, -0.1, 0.35, 0.75].map((k, i) => (
            <Path
              key={k}
              d={`M0 ${y(k) + 3}L${30 + ((seed + i * 13) % 14)} ${y(k)}L${62 + ((seed + i * 7) % 14)} ${y(k) + 2.5}L100 ${y(k) - 2}`}
              {...line}
              strokeLinejoin="round"
              strokeWidth={2.6}
              opacity={strong}
            />
          ))}
        </>
      );
    case 'crimp':
      // One thin bright lip, with diagonal scratches under it.
      return (
        <>
          <Path
            d={`M${x(-0.72)} ${y(-0.5)}Q50 ${y(-0.85)} ${x(0.72)} ${y(-0.5)}`}
            stroke="#FFFFFF"
            strokeWidth={2.6}
            strokeLinecap="round"
            fill="none"
            opacity={dark ? 0.35 : 0.65}
          />
          {range(11).map((i) => (
            <Path
              key={i}
              d={`M${10 + i * 8} ${y(0.1)}l-5 ${down * 30}`}
              {...line}
              strokeWidth={2.2}
              opacity={strong}
            />
          ))}
        </>
      );
  }
}
