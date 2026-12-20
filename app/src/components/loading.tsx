import { StyleSheet } from 'react-native';
import Animated, { cubicBezier, FadeOut, useReducedMotion } from 'react-native-reanimated';

import { useTheme } from '@/theme';
import { Hold } from './hold';

const SQUEEZE = {
  '0%': { transform: [{ scaleX: 1 }, { scaleY: 1 }] },
  '45%': { transform: [{ scaleX: 1.12 }, { scaleY: 0.84 }] },
  '70%': { transform: [{ scaleX: 0.96 }, { scaleY: 1.05 }] },
  '100%': { transform: [{ scaleX: 1 }, { scaleY: 1 }] },
} as const;
const EASE_IN_OUT = cubicBezier(0.77, 0, 0.175, 1);

/** One hold getting squeezed. Has no words, because the fonts may still be loading. */
export function Loading({ onLayout }: { onLayout?: () => void }) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  return (
    <Animated.View
      onLayout={onLayout}
      exiting={FadeOut.duration(180)}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading BouldR"
      style={[styles.screen, { backgroundColor: theme.panel }]}
    >
      <Animated.View
        style={
          !reduced && {
            animationName: SQUEEZE,
            animationDuration: 1100,
            animationIterationCount: 'infinite',
            animationTimingFunction: EASE_IN_OUT,
          }
        }
      >
        <Hold color="orange" shape={{ family: 'jug', seed: 12 }} difficulty={0} size={150} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
