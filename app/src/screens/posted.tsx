import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { GradeTag } from '@/components/grade-tag';
import { slam, thud } from '@/components/haptics';
import { Hold } from '@/components/hold';
import { Press } from '@/components/press';
import { Stickers } from '@/components/stickers';
import { WallSurface } from '@/components/wall-surface';
import { isNewBest, nuggetFor } from '@/data/nugget';
import { useStore } from '@/data/store';
import type { Climb, Result } from '@/data/types';
import { fonts, holdColors, roomTint, useTheme } from '@/theme';

/** Full celebrations shown per result before the quick version takes over. */
const FULL_SHOWS = 2;

type Timeline = { fly: number; tighten: number; settle: number };

/** Seconds. fly: hold travels in. tighten: bolt turns. settle: wall reacts. */
const timelines: Record<Result, { full: Timeline; quick: Timeline }> = {
  sent: {
    full: { fly: 0.38, tighten: 0.36, settle: 0.6 },
    quick: { fly: 0.2, tighten: 0.1, settle: 0.35 },
  },
  flash: {
    full: { fly: 0.3, tighten: 0, settle: 1.3 },
    quick: { fly: 0.18, tighten: 0, settle: 0.6 },
  },
  project: {
    full: { fly: 0.38, tighten: 0, settle: 1.1 },
    quick: { fly: 0.2, tighten: 0, settle: 0.5 },
  },
};

/** Grid positions of the eight holds already on the wall around the new one. */
const spots = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
];

/** A damped spring as a function of time, so skipping is just jumping the clock to the end. */
function ring(t: number, decay: number, speed: number) {
  'worklet';
  return t <= 0 ? 0 : Math.exp(-decay * t) * Math.sin(speed * t);
}
function easeOut(x: number) {
  'worklet';
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
}

type Clock = { t: SharedValue<number>; impact: number; total: number };

export function Posted({ id }: { id: string }) {
  const { climbs } = useStore();
  const climb = climbs.find((other) => other.id === id);
  // A reload on this screen loses the in-memory climb.
  useEffect(() => {
    if (!climb) router.replace('/');
  }, [climb]);
  return climb ? <Celebration climb={climb} /> : null;
}

function Celebration({ climb }: { climb: Climb }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const { climbs, gyms, posted, undoFinish } = useStore();
  const gym = gyms.find((other) => other.id === climb.gymId);

  const best = isNewBest(climb, climbs);
  const flash = climb.result === 'flash';
  const sent = climb.result === 'sent';
  const project = climb.result === 'project';
  const wave = flash || best; // The whole wall joins in.

  const [run, setRun] = useState({ n: 0, full: posted[climb.result] <= FULL_SHOWS || best });
  const rock = gym?.rock !== undefined;
  const timeline = timelines[climb.result][run.full ? 'full' : 'quick'];
  const { fly, settle } = timeline;
  const tighten = rock ? 0 : timeline.tighten; // Nobody bolts holds onto real rock.
  const impact = fly + tighten;
  const total = impact + (best && run.full ? Math.max(settle, 1.1) : settle);
  const t = useSharedValue(0);
  const clock: Clock = { t, impact, total };

  useEffect(() => {
    t.set(0);
    // The clock is linear; the motion curves are applied to it. Reduced motion jumps to the end.
    t.set(
      reduced
        ? total
        : withTiming(total, {
            duration: total * 1000,
            easing: Easing.linear,
            reduceMotion: ReduceMotion.Never,
          }),
    );
  }, [run, reduced, total, t]);

  useAnimatedReaction(
    () => t.get() >= impact,
    (landed, before) => {
      if (landed && before === false) scheduleOnRN(wave ? slam : thud);
    },
    [impact, wave],
  );

  const stage = Math.min(height * 0.5, 440);
  const gap = Math.min(width, 440) / 3.1;
  const holdSize = gap * (wave ? 1.35 : 1.15);
  const floodSize = Math.hypot(width, height) * 2;
  const centerY = insets.top + stage / 2;
  const neighbours = climbs.filter((other) => other.id !== climb.id).slice(0, spots.length);

  const landing = useAnimatedStyle(() => {
    const now = t.get();
    const arrive = easeOut(now / fly);
    const after = now - impact;
    let rotate = 0;
    if (sent && !rock) {
      // Three clicks of a ratchet rather than one smooth turn.
      const turn = Math.min(1, Math.max(0, (now - fly) / tighten)) * 3;
      rotate = now >= impact ? 0 : -90 * (1 - (Math.floor(turn) + easeOut(turn % 1)) / 3);
    } else {
      rotate = -35 * (1 - arrive);
    }
    if (project && after > 0) {
      // One loose bolt: it swings until it finds its angle.
      const rest = rock ? 0 : 13;
      rotate = now >= total ? rest : rest * (1 - Math.exp(-5 * after)) + ring(after, 3.2, 13) * 26;
    }
    const squash = ring(after, 9, 26) * (wave ? 0.34 : 0.2);
    const lift = (1 - arrive) * 1.3 + (after < 0 ? 0.12 * arrive : 0);
    return {
      opacity: Math.min(1, arrive * 3),
      transform: [
        { translateY: (1 - arrive) * stage * 0.75 },
        { rotate: `${rotate}deg` },
        { scaleX: 1 + lift + squash },
        { scaleY: 1 + lift - squash },
      ],
    };
  });
  // Settles to a wash pale enough for text to stay readable over any route colour.
  const wash = theme.dark ? 0.2 : 0.3;
  const flood = useAnimatedStyle(() => {
    const after = t.get() - impact;
    const k = easeOut(after / 0.5);
    return { opacity: after <= 0 ? 0 : 0.95 - (0.95 - wash) * k, transform: [{ scale: 0.05 + k * 0.95 }] };
  });
  // Slapped on once the hold has landed.
  const sticker = useAnimatedStyle(() => {
    const k = easeOut((t.get() - impact - 0.08) / 0.2);
    return { opacity: k, transform: [{ scale: 1.7 - 0.7 * k }] };
  });
  const titleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + (wave ? 0.3 : 0.08) * ring(t.get() - impact, 7, 16) }],
  }));

  const rockWords = {
    flash: { title: 'Flashed!', line: 'First go on real rock. Rude.' },
    sent: { title: 'Topped out.', line: 'The rock didn’t move. You did.' },
    project: { title: 'Not yet.', line: 'It has sat there for ages. It can wait.' },
  };
  const plasticWords = {
    flash: { title: 'Flashed!', line: 'Not a speck of chalk on it.' },
    sent: {
      title: 'Sent.',
      line:
        climb.attempts >= 5
          ? `${climb.attempts} tries. That one fought back.`
          : 'Bolted on and going nowhere.',
    },
    project: { title: 'Not yet.', line: 'On the wall anyway. Come back for it.' },
  };
  const words = (rock ? rockWords : plasticWords)[climb.result];

  return (
    <Pressable
      accessible={false}
      onPress={() => t.set(total)} // Tap anywhere to skip to the end.
      style={{ flex: 1, overflow: 'hidden', backgroundColor: roomTint(theme, climb.holdColor) }}
    >
      <View style={{ height: stage + insets.top }}>
        <WallSurface width={width} height={stage + insets.top} gap={gap / 2} outdoors={rock} />
        {flash && (
          <Animated.View
            style={[
              {
                position: 'absolute',
                left: width / 2 - floodSize / 2,
                top: centerY - floodSize / 2,
                width: floodSize,
                height: floodSize,
                borderRadius: floodSize / 2,
                backgroundColor: holdColors[climb.holdColor].face,
              },
              flood,
            ]}
          />
        )}
        {neighbours.map((other, i) => (
          <Neighbour
            key={other.id}
            climb={other}
            x={width / 2 + spots[i][0] * gap}
            y={centerY + spots[i][1] * gap}
            size={gap * 0.82}
            distance={Math.hypot(spots[i][0], spots[i][1])}
            side={spots[i][0] || 1}
            wave={wave}
            clock={clock}
          />
        ))}
        {sent &&
          Array.from({ length: 9 }, (_, i) => (
            <Puff
              key={i}
              i={i}
              x={width / 2}
              y={centerY}
              reach={gap * 0.95}
              color={theme.chalk}
              clock={clock}
            />
          ))}
        <Animated.View
          style={[
            { position: 'absolute', left: width / 2 - holdSize / 2, top: centerY - holdSize / 2 },
            landing,
          ]}
        >
          <Hold
            color={climb.holdColor}
            difficulty={climb.grade.difficulty}
            size={holdSize}
            shape={climb.shape}
            attempts={climb.attempts}
            glossy={flash}
          />
          <Animated.View style={[StyleSheet.absoluteFill, sticker]}>
            <Stickers climb={climb} size={holdSize} />
          </Animated.View>
        </Animated.View>
      </View>

      <View style={styles.words} accessibilityLiveRegion="polite">
        <Animated.View style={titleStyle}>
          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            style={[styles.title, { color: theme.ink, fontSize: flash ? 72 : 56 }]}
          >
            {words.title}
          </Text>
        </Animated.View>
        <Text style={[styles.line, { color: theme.ink }]}>
          {climb.campus && !project ? 'No feet. Show-off.' : words.line}
        </Text>
        <View style={[styles.nugget, { backgroundColor: theme.panel }]}>
          <GradeTag grade={climb.grade} />
          <Text style={[styles.nuggetText, { color: theme.ink }]}>
            {nuggetFor(climb, climbs, gym?.name ?? 'this gym')}
          </Text>
        </View>
      </View>

      <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.links}>
          {!reduced && (
            <Press
              onPress={() => setRun((before) => ({ n: before.n + 1, full: true }))}
              style={styles.replay}
            >
              <Text style={[styles.replayText, { color: theme.ink }]}>Play it again</Text>
            </Press>
          )}
          {climb.notYet && (
            <Press
              accessibilityLabel="Undo, change back to Not yet"
              onPress={() => {
                router.dismissTo('/');
                undoFinish(climb.id);
              }}
              style={styles.replay}
            >
              <Text style={[styles.replayText, { color: theme.ink }]}>Undo</Text>
            </Press>
          )}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Press
            outerStyle={{ flex: 1 }}
            onPress={() => router.replace('/log')}
            style={[styles.button, { backgroundColor: theme.raised }]}
          >
            <Text style={[styles.buttonText, { color: theme.ink }]}>Log another</Text>
          </Press>
          <Press
            outerStyle={{ flex: 1 }}
            onPress={() => router.dismissTo(climb.shared ? '/feed' : '/')}
            style={[styles.button, { backgroundColor: theme.ink }]}
          >
            <Text style={[styles.buttonText, { color: theme.panel }]}>
              {climb.shared ? 'See it posted' : 'See my wall'}
            </Text>
          </Press>
        </View>
      </View>
    </Pressable>
  );
}

type NeighbourProps = {
  climb: Climb;
  x: number;
  y: number;
  size: number;
  distance: number;
  side: number;
  wave: boolean;
  clock: Clock;
};

function Neighbour({ climb, x, y, size, distance, side, wave, clock }: NeighbourProps) {
  const { t, impact, total } = clock;
  const style = useAnimatedStyle(() => {
    const now = t.get();
    const after = now >= total ? 0 : now - impact - distance * (wave ? 0.09 : 0.03);
    // Flash or new best: every hold jumps, rippling outwards. Normal send: a quick rattle.
    const jump = wave ? ring(after, 4.5, 14) : 0;
    const shake = wave ? 0 : ring(after, 9, 48);
    return {
      transform: [
        { translateY: -34 * jump },
        { rotate: `${side * (14 * jump + 7 * shake)}deg` },
        { scale: 1 + 0.22 * jump },
      ],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2 }, style]}>
      <Hold
        color={climb.holdColor}
        difficulty={climb.grade.difficulty}
        size={size}
        shape={climb.shape}
        attempts={climb.attempts}
        glossy={climb.result === 'flash'}
      />
    </Animated.View>
  );
}

type PuffProps = { i: number; x: number; y: number; reach: number; color: string; clock: Clock };

function Puff({ i, x, y, reach, color, clock }: PuffProps) {
  const { t, impact } = clock;
  const angle = (i / 9) * Math.PI * 2 + 0.3;
  const size = 34 + ((i * 13) % 24);
  const style = useAnimatedStyle(() => {
    const k = (t.get() - impact) / 0.35;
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

const styles = StyleSheet.create({
  words: { flex: 1, paddingHorizontal: 24, justifyContent: 'center', alignItems: 'center', gap: 6 },
  title: { fontFamily: fonts.display, textAlign: 'center' },
  line: { fontFamily: fonts.body, fontSize: 18, textAlign: 'center' },
  nugget: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    marginTop: 10,
  },
  nuggetText: { fontFamily: fonts.bold, fontSize: 15, flexShrink: 1 },
  actions: { paddingHorizontal: 16, gap: 6 },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 28 },
  replay: { minHeight: 44, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  replayText: { fontFamily: fonts.bold, fontSize: 15, textDecorationLine: 'underline' },
  button: {
    minHeight: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  buttonText: { fontFamily: fonts.display, fontSize: 19 },
});
