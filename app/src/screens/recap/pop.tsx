import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

type Props = {
  delay?: number;
  /** Where it arrives from, in points below its resting place. Negative drops it in. */
  from?: number;
  /** Degrees of spin on the way in. */
  spin?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** Springs its children into place once, when the slide appears. */
export function Pop({ delay = 0, from = 50, spin = 0, style, children }: Props) {
  const reduced = useReducedMotion();
  const p = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    if (!reduced) p.set(withDelay(delay, withSpring(1, { duration: 650, dampingRatio: 0.6 })));
  }, [delay, reduced, p]);

  const motion = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, p.get() * 2.5)),
    transform: [{ translateY: (1 - p.get()) * from }, { rotate: `${(1 - p.get()) * spin}deg` }],
  }));
  return <Animated.View style={[style, motion]}>{children}</Animated.View>;
}
