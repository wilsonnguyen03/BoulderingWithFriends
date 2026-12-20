import { useMemo, useState, type ReactNode } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { slam, thud, tick } from '@/components/haptics';
import { Hold } from '@/components/hold';
import { noise, pickShape } from '@/components/hold-shape';
import { easeOut, ring } from '@/components/motion';
import { Puff, PUFFS } from '@/components/puff';
import { WallSurface } from '@/components/wall-surface';
import { holdColorIds, useTheme } from '@/theme';
import { CLEAR, moves, poseAt, SETTLE, type Leg, type Move } from './moves';

export type Station = { x: number; y: number };
const STREAKS = 18;
const totalFor = (move: Move) => {
  'worklet';
  return moves[move].seconds + SETTLE;
};

/** Runs the climb: which hold we are on, and the clock for moving to the next one. */
export function useClimb(stations: Station[]) {
  const reduced = useReducedMotion();
  const [at, setAt] = useState(0);
  const [before, setBefore] = useState(0);
  const [move, setMove] = useState<Move>('reach');
  const [moving, setMoving] = useState(false);
  const leg = useSharedValue<Leg>({
    from: 0,
    to: 0,
    move: 'reach',
    x0: stations[0].x,
    y0: stations[0].y,
    x1: stations[0].x,
    y1: stations[0].y,
  });
  // Starts at the moment of catching the first hold, so the screen opens with a little life.
  const t = useSharedValue<number>(reduced ? totalFor('reach') : moves.reach.seconds);

  const run = () => {
    'worklet';
    const total = totalFor(leg.get().move);
    t.set(
      withTiming(total, {
        duration: (total - t.get()) * 1000,
        easing: Easing.linear,
        reduceMotion: ReduceMotion.Never,
      }),
    );
  };
  const land = (how: Move) => {
    setMoving(false);
    if (how === 'dyno') slam();
    else thud();
  };

  const go = (to: number, how: Move) => {
    if (moving) return;
    Keyboard.dismiss();
    tick();
    const next: Leg = {
      from: at,
      to,
      move: how,
      x0: stations[at].x,
      y0: stations[at].y,
      x1: stations[to].x,
      y1: stations[to].y,
    };
    setBefore(at);
    if (reduced) {
      leg.set(next);
      t.set(totalFor(how));
      setAt(to);
      return;
    }
    setMove(how);
    setMoving(true);
    // Both in one UI-thread step, or a frame could show the old clock on the new move.
    scheduleOnUI(() => {
      'worklet';
      leg.set(next);
      t.set(0);
      run();
    });
  };

  // The question swaps while it is out of sight.
  useAnimatedReaction(
    () => t.get() >= CLEAR,
    (cleared, was) => {
      if (cleared && was === false) scheduleOnRN(setAt, leg.get().to);
    },
  );
  useAnimatedReaction(
    () => t.get() >= moves[leg.get().move].seconds,
    (caught, was) => {
      if (caught && was === false) scheduleOnRN(land, leg.get().move);
    },
  );

  return {
    at,
    before,
    move,
    moving,
    go,
    start: () => {
      if (!reduced) scheduleOnUI(run);
    },
    skip: () => t.set(totalFor(move)),
    t,
    leg,
  };
}
export type Climb = ReturnType<typeof useClimb>;

type WallProps = {
  climb: Climb;
  stations: Station[];
  /** Stations that could come next, so their part of the wall is drawn before we get there. */
  next: number[];
  width: number;
  height: number;
  /** Where on the screen the hold we are hanging on sits. */
  gripY: number;
  /** Nothing is bolted on above this: it is the top of the wall. */
  topY: number;
  grips: ReactNode[];
  gripSize: number;
};

export function Wall(props: WallProps) {
  const { climb, stations, next, width, height, gripY, topY, grips, gripSize } = props;
  const theme = useTheme();
  const { t, leg, at, before } = climb;
  const cell = width / 3;
  const gap = width / 6;
  const pose = useDerivedValue(() => poseAt(leg.get(), t.get()));
  const since = useDerivedValue(() => t.get() - moves[leg.get().move].seconds);

  // Only the part of the wall we could see on the way here or to the next hold.
  const nextKey = next.join();
  const cells = useMemo(() => {
    const seen = new Map<string, [number, number]>();
    const look = (x: number, y: number) => {
      for (let c = Math.floor((x - width / 2) / cell); c <= (x + width / 2) / cell; c++) {
        for (let r = Math.floor((y - gripY) / cell); r <= (y - gripY + height) / cell; r++) {
          seen.set(`${c},${r}`, [c, r]);
        }
      }
    };
    const path = (a: Station, b: Station) => {
      const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / cell) || 1;
      for (let i = 0; i <= steps; i++) {
        look(a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps);
      }
    };
    path(stations[before], stations[at]);
    for (const to of nextKey ? nextKey.split(',') : []) path(stations[at], stations[Number(to)]);
    return [...seen.values()].filter(([c, r]) => {
      const x = (c + 0.5) * cell;
      const y = (r + 0.5) * cell;
      const clear = stations.every((s) => Math.hypot(s.x - x, s.y - y) > cell * 1.05);
      return clear && y - cell / 2 > topY && noise(c * 31 + r * 17, 5) < 0.75;
    });
  }, [at, before, nextKey, stations, cell, width, height, gripY, topY]);

  const lean = useAnimatedStyle(() => ({
    transform: [{ rotate: `${pose.get().tilt}deg` }, { scale: pose.get().scale }],
  }));
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateX: width / 2 - pose.get().x }, { translateY: gripY - pose.get().y }],
  }));
  // The bolt grid repeats, so one sheet a little bigger than the screen covers the whole wall.
  const grid = useAnimatedStyle(() => ({
    transform: [
      { translateX: (width / 2 - pose.get().x) % gap },
      { translateY: (gripY - pose.get().y) % gap },
    ],
  }));

  return (
    <View
      style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      pointerEvents="none"
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, { transformOrigin: [width / 2, gripY, 0] }, lean]}
      >
        <Animated.View style={[{ position: 'absolute', left: -gap * 2, top: -gap * 2 }, grid]}>
          <WallSurface width={width + gap * 4} height={height + gap * 4} gap={gap} />
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, slide]}>
          {cells.map(([c, r]) => (
            <WallHold key={`${c},${r}`} c={c} r={r} cell={cell} />
          ))}
          <View
            style={{
              position: 'absolute',
              left: stations[stations.length - 1].x - width * 2,
              top: topY - height * 2,
              width: width * 4,
              height: height * 2,
              backgroundColor: theme.raised,
              borderBottomWidth: 12,
              borderBottomColor: theme.ink,
            }}
          />
          {stations.map((station, i) =>
            i === at || i === before || next.includes(i) ? (
              <Grip key={i} i={i} station={station} size={gripSize} t={t} leg={leg}>
                {grips[i]}
              </Grip>
            ) : null,
          )}
        </Animated.View>
      </Animated.View>
      {Array.from({ length: PUFFS }, (_, i) => (
        <Puff
          key={i}
          i={i}
          x={width / 2}
          y={gripY}
          reach={gripSize * 0.85}
          color={theme.chalk}
          since={since}
        />
      ))}
      {Array.from({ length: STREAKS }, (_, i) => (
        <Streak key={i} i={i} width={width} height={height} color={theme.chalk} t={t} leg={leg} />
      ))}
    </View>
  );
}

function WallHold({ c, r, cell }: { c: number; r: number; cell: number }) {
  const seed = Math.abs(c * 37 + r * 101) % 997;
  const difficulty = noise(seed, 60);
  const size = cell * (0.5 + noise(seed, 61) * 0.36);
  const room = (cell - size) / 2;
  return (
    <View
      style={{
        position: 'absolute',
        left: (c + 0.5) * cell - size / 2 + (noise(seed, 62) - 0.5) * room,
        top: (r + 0.5) * cell - size / 2 + (noise(seed, 63) - 0.5) * room,
        transform: [{ rotate: `${(noise(seed, 64) - 0.5) * 60}deg` }],
      }}
    >
      <Hold
        color={holdColorIds[Math.floor(noise(seed, 65) * holdColorIds.length)]}
        shape={pickShape(difficulty, seed)}
        difficulty={difficulty}
        size={size}
      />
    </View>
  );
}

type Clock = { t: SharedValue<number>; leg: SharedValue<Leg> };

/** A hold we hang on. It takes the weight with a rattle, so you can tell which one it is. */
function Grip({
  i,
  station,
  size,
  t,
  leg,
  children,
}: Clock & { i: number; station: Station; size: number; children: ReactNode }) {
  const rattle = useAnimatedStyle(() => {
    const { to, from, move } = leg.get();
    const now = t.get();
    const { seconds } = moves[move];
    let turn = 0;
    let drop = 0;
    if (to === i && now < seconds + SETTLE) {
      const power = move === 'dyno' ? 1.5 : 1;
      turn = ring(now - seconds, 5, 44) * 9 * power;
      drop = ring(now - seconds, 7, 18) * 10 * power;
    } else if (from === i && now < 0.3) {
      // Pushing off it.
      turn = Math.sin(now * 60) * 4 * (1 - now / 0.3);
    }
    return { transform: [{ translateY: drop }, { rotate: `${turn}deg` }] };
  });
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: station.x - size / 2, top: station.y - size / 2 },
        rattle,
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Air rushing past in a dyno. */
function Streak({
  i,
  width,
  height,
  color,
  t,
  leg,
}: Clock & { i: number; width: number; height: number; color: string }) {
  const length = 90 + noise(i, 70) * 170;
  const start = noise(i, 71) * height;
  const speed = 1900 + noise(i, 72) * 1500;
  const style = useAnimatedStyle(() => {
    const now = t.get();
    const { air } = poseAt(leg.get(), now);
    return {
      opacity: air,
      transform: [
        { translateY: ((start + now * speed) % (height + length)) - length },
        { scaleY: 0.4 + 0.6 * easeOut(air) },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: ((i + 0.2 + noise(i, 73) * 0.6) / STREAKS) * width,
          top: 0,
          width: 3 + (i % 3) * 1.5,
          height: length,
          borderRadius: 4,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}
