import { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { fonts, holdColors, isRock, useTheme, type HoldColorId } from '@/theme';
import { RockFace } from './hold';
import { blend, extentOf, holdPath, outlineOf, type HoldShape } from './hold-shape';
import { HoldTexture } from './hold-texture';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedG = Animated.createAnimatedComponent(G);
const DRAG_RANGE = 240; // points of drag from easiest to hardest
const SETTLE = { duration: 400, dampingRatio: 0.8 };

type Props = {
  /** Read out by screen readers. */
  name?: string;
  color: HoldColorId;
  label: string;
  index: number;
  /** One shape per grade. Squeezing melts each into the next. */
  shapes: HoldShape[];
  size: number;
  /** Live difficulty. The parent also springs it when a grade is tapped. */
  difficulty: SharedValue<number>;
  onStep: (index: number) => void;
};

export function SqueezeHold({ name = 'Grade', color, label, index, shapes, size, difficulty, onStep }: Props) {
  const theme = useTheme();
  const clip = `squeeze-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { face, side, on } = holdColors[color];
  const rock = isRock(color);
  const count = shapes.length;
  const outlines = shapes.map((shape, i) => outlineOf(shape, i / (count - 1), rock));
  const start = useSharedValue(0);
  const grip = useSharedValue(0);
  const touching = useSharedValue(false);

  const clamp = (v: number) => {
    'worklet';
    return Math.min(1, Math.max(0, v));
  };
  const begin = () => {
    'worklet';
    start.set(difficulty.get());
    touching.set(true);
    grip.set(withSpring(1, { duration: 200, dampingRatio: 1 }));
  };
  const release = () => {
    'worklet';
    touching.set(false);
    grip.set(withSpring(0, { duration: 400, dampingRatio: 0.5 }));
    const steps = count - 1;
    difficulty.set(withSpring(Math.round(difficulty.get() * steps) / steps, SETTLE));
  };

  const pan = usePanGesture({
    maxPointers: 1,
    activeOffsetY: [-6, 6],
    onActivate: begin,
    onUpdate: (e) => {
      'worklet';
      difficulty.set(clamp(start.get() - e.translationY / DRAG_RANGE));
    },
    onDeactivate: release,
  });
  const pinch = usePinchGesture({
    onActivate: begin,
    onUpdate: (e) => {
      'worklet';
      // Squeezing in makes the hold smaller and harder. Spreading out makes it a jug again.
      difficulty.set(clamp(start.get() + (1 - e.scale) * (e.scale < 1 ? 1.4 : 0.8)));
    },
    onDeactivate: release,
  });
  const gesture = useSimultaneousGestures(pan, pinch);

  // Crosses to React only when a grade boundary is passed, never per frame.
  useAnimatedReaction(
    () => Math.round(difficulty.get() * (count - 1)),
    (now, before) => {
      if (before !== null && now !== before && touching.get()) scheduleOnRN(onStep, now);
    },
    [count, onStep],
  );

  // `difficulty` has to be read right here: Reanimated does not track reads hidden in a helper.
  const outline = useDerivedValue(() => {
    const at = clamp(difficulty.get()) * (count - 1);
    const i = Math.min(count - 2, Math.floor(at));
    return blend(outlines[i], outlines[i + 1], at - i);
  });
  const shadowProps = useAnimatedProps(() => ({ d: holdPath(outline.get(), rock, 9) }));
  const sideProps = useAnimatedProps(() => ({ d: holdPath(outline.get(), rock, 4) }));
  const faceProps = useAnimatedProps(() => ({ d: holdPath(outline.get(), rock) }));
  const planeProps = useAnimatedProps(() => ({ d: holdPath(outline.get(), true, -5, 0.8) }));
  // The surface belongs to one grade, so it fades out between grades and back in on the next.
  const surfaceProps = useAnimatedProps(() => {
    const away = Math.abs(clamp(difficulty.get()) * (count - 1) - index);
    return { opacity: Math.max(0, 1 - away * 2.2) };
  });
  const squash = useAnimatedStyle(() => ({
    transform: [{ scaleX: 1 + grip.get() * 0.05 }, { scaleY: 1 - grip.get() * 0.06 }],
  }));

  const step = (by: number) => {
    const next = Math.min(count - 1, Math.max(0, index + by));
    if (next === index) return;
    difficulty.set(withSpring(next / (count - 1), SETTLE));
    onStep(next);
  };

  // Fit the label to the part of the hold behind it: pinches are narrow, crimps are thin.
  const { rx, up, down } = extentOf(outlines[index]);
  const labelWidth = rx * 0.88 * size * 0.86;
  const fontSize = Math.max(
    20,
    Math.min(size * 0.23, labelWidth / (label.length * 0.62), Math.min(up, down) * 0.88 * size * 0.85),
  );

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={styles.touch}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={name}
        accessibilityValue={{ text: `${label}, ${index + 1} of ${count}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      >
        <Animated.View style={[{ width: size, height: size }, squash]}>
          <Svg width={size} height={size} viewBox="0 0 100 100">
            <AnimatedPath animatedProps={shadowProps} fill={theme.shadow} />
            <AnimatedPath animatedProps={sideProps} fill={side} />
            <AnimatedPath animatedProps={faceProps} fill={face} />
            {rock && <AnimatedPath animatedProps={planeProps} fill="#FFFFFF" opacity={0.18} />}
            <Defs>
              <ClipPath id={clip}>
                <Path d={holdPath(outlines[index], rock)} />
              </ClipPath>
            </Defs>
            <AnimatedG animatedProps={surfaceProps}>
              <G clipPath={`url(#${clip})`}>
                {rock && <RockFace seed={shapes[index].seed} side={side} />}
                <HoldTexture color={color} shape={shapes[index]} outline={outlines[index]} />
              </G>
            </AnimatedG>
          </Svg>
          <View style={styles.labelBox} pointerEvents="none">
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              allowFontScaling={false}
              style={[
                styles.label,
                {
                  color: on,
                  width: Math.max(labelWidth, size * 0.36),
                  fontSize,
                },
              ]}
            >
              {label}
            </Text>
          </View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  touch: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  labelBox: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: '4%',
  },
  label: { fontFamily: fonts.display, textAlign: 'center' },
});
