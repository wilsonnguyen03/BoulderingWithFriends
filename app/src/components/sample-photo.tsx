import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { holdColors, type HoldColorId } from '@/theme';
import { Hold } from './hold';
import { pickShape } from './hold-shape';

const spots = [
  [0.2, 0.78, 0],
  [0.48, 0.6, 0.3],
  [0.3, 0.38, 0.6],
  [0.62, 0.22, 0.4],
];

/** Drawn stand-in for a climb photo. Phase 1 has no camera or photo library. */
export function SamplePhoto({ color, width, height }: { color: HoldColorId; width: number; height: number }) {
  const hold = Math.min(width, height) * 0.34;
  return (
    <View
      style={{ width, height, borderRadius: 10, overflow: 'hidden' }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Sample photo of a ${holdColors[color].name.toLowerCase()} climb`}
    >
      <Svg width={width} height={height} viewBox="0 0 100 100" preserveAspectRatio="none">
        <Rect width={100} height={100} fill="#8FA3AE" />
        <Path d="M0 0H58L36 100H0Z" fill="#A9BAC3" />
        <Path d="M0 88H100V100H0Z" fill="#3F5361" />
      </Svg>
      {spots.map(([x, y, difficulty], i) => (
        <View key={i} style={{ position: 'absolute', left: x * width - hold / 2, top: y * height - hold / 2 }}>
          <Hold color={color} difficulty={difficulty} size={hold} shape={pickShape(difficulty, i * 9)} bolt={false} />
        </View>
      ))}
    </View>
  );
}
