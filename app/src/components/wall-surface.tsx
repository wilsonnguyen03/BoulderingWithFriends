import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

type Props = { width: number; height: number; gap: number; outdoors?: boolean };

/** What the holds sit on: a gym's T-nut grid, or the bedding lines of a rock face. */
export function WallSurface({ width, height, gap, outdoors }: Props) {
  const theme = useTheme();
  let path = '';
  if (outdoors) {
    for (let y = gap * 0.6, row = 0; y < height; y += gap * 1.3, row++) {
      const dip = gap * (0.25 + (row % 3) * 0.2);
      const start = row % 2 ? width * 0.12 : 0;
      path +=
        `M${start.toFixed(1)} ${y.toFixed(1)}L${(width * 0.3).toFixed(1)} ${(y + dip).toFixed(1)}` +
        `L${(width * 0.52).toFixed(1)} ${(y + dip * 0.4).toFixed(1)}` +
        `L${(width * (row % 2 ? 1 : 0.86)).toFixed(1)} ${(y + dip * 1.4).toFixed(1)}`;
    }
  } else {
    // One path, so a tall wall stays cheap to draw.
    for (let y = gap / 2; y < height; y += gap) {
      for (let x = (width / 2) % gap; x < width; x += gap) {
        path += `M${x.toFixed(1)} ${y.toFixed(1)}h0.01`;
      }
    }
  }
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Path
        d={path}
        stroke={theme.bolt}
        strokeWidth={outdoors ? 3 : 6}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
