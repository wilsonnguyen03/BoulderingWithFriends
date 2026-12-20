import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccountForm, type AccountMoment } from '@/components/account-form';
import { TextLink } from '@/components/form';
import { slam, thud, tick } from '@/components/haptics';
import type { HoldShape } from '@/components/hold-shape';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { SqueezeHold } from '@/components/squeeze-hold';
import { useEnterApp } from '@/components/use-enter-app';
import { WallSurface } from '@/components/wall-surface';
import { useStore } from '@/data/store';
import { fonts, roomTint, useTheme, type HoldColorId } from '@/theme';

/** The hold above the form keeps an eye on what you are doing. */
const faces: { word: string; color: HoldColorId; shape: HoldShape }[] = [
  { word: 'Hey!', color: 'orange', shape: { family: 'jug', seed: 12 } },
  { word: 'Who?', color: 'blue', shape: { family: 'ear', seed: 9 } },
  { word: 'Shhh', color: 'purple', shape: { family: 'pocket', seed: 22 } },
  { word: 'Nope', color: 'red', shape: { family: 'jug', seed: 40 } },
  { word: 'Allez!', color: 'green', shape: { family: 'jug', seed: 71 } },
];
const shapes = faces.map((face) => face.shape);
const faceFor: Record<AccountMoment, number> = { email: 1, password: 2, problem: 3 };
const ALLEZ = 4;

export function LogIn() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { setUp, logIn } = useStore();
  const leave = useEnterApp();
  const [face, setFace] = useState(0);
  const [going, setGoing] = useState(false);
  const difficulty = useSharedValue(0);
  const shake = useSharedValue(0);
  const launch = useSharedValue(0);
  const { word, color } = faces[face];

  const show = (next: number) => {
    const to = next / (faces.length - 1);
    difficulty.set(reduced ? to : withSpring(to, { duration: 350, dampingRatio: 0.7 }));
    setFace(next);
  };
  const react = (moment: AccountMoment) => {
    show(faceFor[moment]);
    if (moment !== 'problem') return;
    thud();
    if (reduced) return;
    const step = (to: number) => withTiming(to, { duration: 60 });
    shake.set(withSequence(step(1), step(-1), step(0.7), step(-0.4), step(0)));
  };
  const submit = () => {
    if (going) return;
    setGoing(true);
    slam();
    show(ALLEZ);
    if (reduced) return;
    // Crouch, then off the top of the screen.
    launch.set(
      withSequence(
        withTiming(-0.06, { duration: 220 }),
        withTiming(1, { duration: 330, easing: Easing.bezier(0.5, 0, 0.75, 0.4) }),
      ),
    );
  };
  useEffect(() => {
    if (!going) return;
    const inside = setUp;
    const enter = () => {
      logIn();
      leave(inside ? 'back' : 'home');
    };
    const timer = setTimeout(enter, reduced ? 300 : 520);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [going]);

  const body = useAnimatedStyle(() => ({
    transform: [
      { translateX: shake.get() * 14 },
      { translateY: -launch.get() * height * 0.6 },
      { rotate: `${shake.get() * 5}deg` },
    ],
  }));
  const size = Math.min(width * 0.5, height * 0.22, 220);

  return (
    <Animated.View
      style={{
        flex: 1,
        backgroundColor: roomTint(theme, color),
        transitionProperty: 'backgroundColor',
        transitionDuration: 200,
      }}
    >
      <WallSurface width={width} height={height} gap={width / 6} />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 6 }}
        >
          <View style={styles.faceArea}>
            <Animated.View style={[{ height: size }, body]}>
              <SqueezeHold
                name="A hold to squeeze, just for fun"
                color={color}
                label={word}
                index={face}
                shapes={shapes}
                size={size}
                difficulty={difficulty}
                onStep={(next) => {
                  tick();
                  setFace(next);
                }}
              />
            </Animated.View>
          </View>
          <View
            style={[
              styles.card,
              { backgroundColor: theme.panel, paddingBottom: Math.max(insets.bottom, 6) },
            ]}
          >
            <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
              Welcome back
            </Text>
            <AccountForm onDone={submit} onMoment={react} />
            <View style={styles.links}>
              <TextLink label="Forgot password?" onPress={() => router.push('/forgot-password')} />
              <TextLink label="I’m new here" onPress={() => router.replace('/sign-up')} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <Press
        accessibilityLabel="Back"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))}
        outerStyle={{ position: 'absolute', left: 10, top: insets.top + 6 }}
        style={[styles.back, { backgroundColor: theme.panel }]}
      >
        <Icon name="left" color={theme.ink} />
      </Press>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  faceArea: { flexGrow: 1, justifyContent: 'center' },
  card: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 14,
    gap: 8,
  },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36 },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
