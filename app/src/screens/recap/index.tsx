import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { buildRecap, recapYear } from '@/data/recap';
import { ME } from '@/data/sample';
import { useStore } from '@/data/store';
import { fonts, holdColors, useTheme } from '@/theme';
import { slidesFor } from './slides';

const SLIDE_MS = 6000;
const HEADER = 64;

/** The year as a tap-through story: tap right for next, left for back, hold to pause. */
export function RecapStory() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { climbs, gyms, people } = useStore();
  const [index, setIndex] = useState(0);
  const [screenReader, setScreenReader] = useState(false);
  const progress = useSharedValue(0);

  const person = people.find((other) => other.id === ME);
  const recap = buildRecap(climbs, gyms, recapYear(new Date()));
  const slides = recap && person ? slidesFor(recap, person) : [];
  const last = index >= slides.length - 1;
  // Nobody using a screen reader or reduced motion should be raced through the slides.
  const timed = !reduced && !screenReader && !last;

  useEffect(() => {
    // The web version always answers yes, which would stop the preview from ever moving on.
    if (Platform.OS === 'web') return;
    AccessibilityInfo.isScreenReaderEnabled().then(setScreenReader);
    const listener = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    return () => listener.remove();
  }, []);

  const go = (to: number) => setIndex(Math.min(slides.length - 1, Math.max(0, to)));

  const play = () => {
    if (!timed) return;
    const next = index + 1;
    progress.set(
      withTiming(
        1,
        { duration: SLIDE_MS * (1 - progress.get()), easing: Easing.linear },
        (finished) => {
          if (finished) scheduleOnRN(setIndex, next);
        },
      ),
    );
  };
  const pause = () => cancelAnimation(progress);

  useEffect(() => {
    progress.set(0);
    play();
    return pause;
    // Restart the clock only when the slide or the timing rule changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, timed]);

  if (!recap || !person) {
    return (
      <View style={[styles.empty, { backgroundColor: theme.panel }]}>
        <Text style={[styles.emptyTitle, { color: theme.ink }]}>Your year is still being set.</Text>
        <Text style={[styles.emptyText, { color: theme.ink }]}>Log five climbs to unlock it.</Text>
        <Press
          onPress={() => router.back()}
          style={[styles.emptyButton, { backgroundColor: theme.ink }]}
        >
          <Text style={[styles.emptyText, { color: theme.panel }]}>Back to my wall</Text>
        </Press>
      </View>
    );
  }

  const slide = slides[index];
  const { face, on } = holdColors[slide.background];
  const tapZone = (side: 'left' | 'right') => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={side === 'left' ? 'Previous slide' : 'Next slide'}
      onPressIn={pause}
      onPressOut={play}
      onPress={() => go(index + (side === 'left' ? -1 : 1))}
      onLongPress={() => {}} // Holding pauses, so letting go must not count as a tap.
      delayLongPress={250}
      style={{ flex: side === 'left' ? 1 : 2 }}
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: face }}>
      <StatusBar style={on === '#FFFFFF' ? 'light' : 'dark'} />
      <View style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>
        {tapZone('left')}
        {tapZone('right')}
      </View>

      <View
        key={slide.id}
        pointerEvents={last ? 'box-none' : 'none'}
        accessible={!last}
        accessibilityLabel={slide.summary}
        accessibilityLiveRegion="polite"
        style={{ flex: 1, paddingTop: insets.top + HEADER, paddingBottom: insets.bottom + 8 }}
      >
        {slide.render({
          recap,
          person,
          width,
          height: height - insets.top - insets.bottom - HEADER - 8,
          ink: on,
        })}
      </View>

      <View style={[styles.header, { top: insets.top + 8 }]} pointerEvents="box-none">
        <View style={styles.bars} pointerEvents="none">
          {slides.map((other, i) => (
            <Bar
              key={other.id}
              color={on}
              state={i < index || last ? 'done' : i === index ? 'current' : 'waiting'}
              progress={progress}
            />
          ))}
        </View>
        <Press accessibilityLabel="Close recap" onPress={() => router.back()} style={styles.close}>
          <Icon name="close" color={on} />
        </Press>
      </View>
    </View>
  );
}

type BarProps = {
  color: string;
  state: 'done' | 'current' | 'waiting';
  progress: SharedValue<number>;
};

function Bar({ color, state, progress }: BarProps) {
  const fill = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: `${(state === 'done' ? 0 : state === 'current' ? progress.get() - 1 : -1) * 100}%`,
      },
    ],
  }));
  return (
    <View style={styles.bar}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: color, opacity: 0.3 }]} />
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color }, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    position: 'absolute',
    left: 16,
    right: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bars: { flex: 1, flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 5, borderRadius: 3, overflow: 'hidden' },
  close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 },
  emptyTitle: { fontFamily: fonts.display, fontSize: 32, textAlign: 'center' },
  emptyText: { fontFamily: fonts.bold, fontSize: 17 },
  emptyButton: {
    minHeight: 54,
    marginTop: 10,
    paddingHorizontal: 24,
    borderRadius: 27,
    justifyContent: 'center',
  },
});
