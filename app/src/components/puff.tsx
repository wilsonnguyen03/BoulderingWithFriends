import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { easeOut } from './motion';

export const PUFFS = 9;

type Props = {
  i: number;
  x: number;
  y: number;
  reach: number;
  color: string;
  /** Seconds since the hold was hit. Nothing shows before zero. */
  since: SharedValue<number>;
};

/** One of the clouds in a burst of chalk. */
export function Puff({ i, x, y, reach, color, since }: Props) {
  const angle = (i / PUFFS) * Math.PI * 2 + 0.3;
  const size = 34 + ((i * 13) % 24);
  const style = useAnimatedStyle(() => {
    const k = since.get() / 0.35;
    const out = easeOut(k);
    return {
      opacity: k <= 0 || k >= 1 ? 0 : 0.85 * (1 - k),
      transform: [
        { translateX: Math.cos(angle) * reach * out },
        { translateY: Math.sin(angle) * reach * 0.8 * out },
        { scale: 0.5 + out },
      ],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: x - size / 2,
          top: y - size / 2,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}
