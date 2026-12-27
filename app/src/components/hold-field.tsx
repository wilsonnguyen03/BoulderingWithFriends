import Svg, { G, Path } from 'react-native-svg';

import type { Climb } from '@/data/types';
import { holdColors, isRock, type HoldColorId } from '@/theme';
import { holdPath, outlineOf } from './hold-shape';

type Props = {
  climbs: Climb[];
  columns: number;
  width: number;
  rowHeight?: number;
  fromBottom?: boolean;
  /** Holds the same colour as what is behind them get an outline, or they would vanish. */
  background?: HoldColorId;
};

/**
 * Many small holds in one drawing. Skips bolts, chalk and shine, so a whole year of climbs
 * costs a fraction of what that many <Hold>s would.
 */
export function HoldField({ climbs, columns, width, rowHeight, fromBottom, background }: Props) {
  const cell = width / columns;
  const step = rowHeight ?? cell * 0.86;
  const height = Math.ceil(climbs.length / columns) * step + (cell - step);
  return (
    <Svg width={width} height={height}>
      {climbs.map((climb, i) => {
        const rock = isRock(climb.holdColor);
        const outline = outlineOf(climb.shape, climb.grade.difficulty, rock);
        const { face, side, on } = holdColors[climb.holdColor];
        const x = ((i % columns) + 0.5) * cell;
        const down = Math.floor(i / columns) * step + cell / 2;
        const y = fromBottom ? height - down : down;
        const tilt = (climb.shape.seed % 30) - 15;
        return (
          <G
            key={climb.id}
            transform={`translate(${x} ${y}) rotate(${tilt}) scale(${cell / 96}) translate(-50 -50)`}
          >
            <Path d={holdPath(outline, rock, 5)} fill={side} />
            <Path
              d={holdPath(outline, rock)}
              fill={face}
              stroke={climb.holdColor === background ? on : undefined}
              strokeWidth={climb.holdColor === background ? 3 : 0}
            />
          </G>
        );
      })}
    </Svg>
  );
}
