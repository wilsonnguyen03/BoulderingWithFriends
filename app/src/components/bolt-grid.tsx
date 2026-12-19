import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

/** The T-nut grid of a climbing wall, drawn as one path so a tall wall stays cheap. */
export function BoltGrid({ width, height, gap }: { width: number; height: number; gap: number }) {
  const theme = useTheme();
  let dots = '';
  for (let y = gap / 2; y < height; y += gap) {
    for (let x = (width / 2) % gap; x < width; x += gap) {
      dots += `M${x.toFixed(1)} ${y.toFixed(1)}h0.01`;
    }
  }
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Path d={dots} stroke={theme.bolt} strokeWidth={6} strokeLinecap="round" />
    </Svg>
  );
}
