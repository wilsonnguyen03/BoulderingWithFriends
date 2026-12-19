import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BoltGrid } from '@/components/bolt-grid';
import { GradeTag } from '@/components/grade-tag';
import { tick } from '@/components/haptics';
import { Hold } from '@/components/hold';
import { holdExtent, seedFrom } from '@/components/hold-shape';
import { Press } from '@/components/press';
import { useStore } from '@/data/store';
import type { Climb } from '@/data/types';
import { fonts, useTheme } from '@/theme';

const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const resultWord = { flash: 'flashed', sent: 'sent', project: 'still projecting' };
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function Wall() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { climbs, gyms, setCurrentGym } = useStore();
  const [gymId, setGymId] = useState<string | null>(null); // null shows every gym
  const [grade, setGrade] = useState<string | null>(null);

  const gym = gyms.find((other) => other.id === gymId);
  const shown = gym ? climbs.filter((climb) => climb.gymId === gym.id) : climbs;
  const topped = shown.filter((climb) => climb.result !== 'project');
  const flashes = shown.filter((climb) => climb.result === 'flash').length;
  // Grades only mean something within a gym, so "hardest" waits until one is chosen.
  const hardest =
    gym &&
    topped.reduce<Climb | null>(
      (top, climb) => (!top || climb.grade.difficulty > top.grade.difficulty ? climb : top),
      null,
    );

  const byGrade = new Map<string, { climb: Climb; count: number }>();
  if (gym) {
    for (const climb of shown) {
      const entry = byGrade.get(climb.grade.label);
      byGrade.set(climb.grade.label, {
        climb: entry?.climb ?? climb,
        count: (entry?.count ?? 0) + 1,
      });
    }
  }
  const grades = [...byGrade.values()].sort(
    (a, b) => a.climb.grade.difficulty - b.climb.grade.difficulty,
  );

  const panels: { key: string; title: string; climbs: Climb[] }[] = [];
  for (const climb of shown) {
    const date = new Date(climb.date);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const current = panels[panels.length - 1];
    if (current?.key === key) current.climbs.push(climb);
    else panels.push({ key, title: months[date.getMonth()], climbs: [climb] });
  }

  const chooseGym = (id: string | null) => {
    tick();
    setGymId(id);
    setGrade(null);
    if (id) setCurrentGym(id); // Logging from here starts at the gym you are looking at.
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.panel }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 110 }}
      >
        <View style={styles.header}>
          <Text style={[styles.name, { color: theme.ink }]}>Mika’s wall</Text>
          <Text style={[styles.summary, { color: theme.ink }]}>
            {plural(topped.length, 'send')}, {plural(flashes, 'flash', 'flashes')}
            {hardest ? `. Hardest so far: ${hardest.grade.label}` : ''}
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.gyms}
        >
          {[{ id: null, name: 'Everywhere' }, ...gyms].map((option) => {
            const selected = option.id === gymId;
            return (
              <Press
                key={option.id ?? 'all'}
                accessibilityState={{ selected }}
                onPress={() => chooseGym(option.id)}
                style={[styles.gym, { backgroundColor: selected ? theme.ink : theme.raised }]}
              >
                <Text style={[styles.bold, { color: selected ? theme.panel : theme.ink }]}>
                  {option.name}
                </Text>
              </Press>
            );
          })}
        </ScrollView>

        {grades.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.grades}
          >
            {grades.map(({ climb, count }) => {
              const { label, colorId, difficulty } = climb.grade;
              const selected = grade === label;
              return (
                <Press
                  key={label}
                  accessibilityLabel={`${label}, ${plural(count, 'hold')}. ${selected ? 'Show all grades' : 'Highlight'}`}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    tick();
                    setGrade(selected ? null : label);
                  }}
                  style={[styles.grade, selected && { backgroundColor: theme.raised }]}
                >
                  <Hold color={colorId ?? 'grey'} difficulty={difficulty} size={40} seed={4} bolt={false} />
                  <Text style={[styles.gradeText, { color: theme.ink }]}>
                    {count} {label}
                  </Text>
                </Press>
              );
            })}
          </ScrollView>
        )}

        {panels.map((panel) => (
          <MonthPanel
            key={panel.key}
            title={panel.title}
            climbs={panel.climbs}
            width={width}
            highlight={grade}
          />
        ))}

        {shown.length === 0 && (
          <View style={styles.empty}>
            <BoltGrid width={width} height={300} gap={width / 8} />
            <Text style={[styles.emptyTitle, { color: theme.ink }]}>Nothing but bolt holes.</Text>
            <Text style={[styles.summary, { color: theme.ink }]}>
              Log a climb here to put up the first hold.
            </Text>
          </View>
        )}
      </ScrollView>

      <View
        pointerEvents="box-none"
        style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 14) }]}
      >
        <Press onPress={() => router.push('/log')} style={[styles.log, { backgroundColor: theme.ink }]}>
          <Text style={[styles.logText, { color: theme.panel }]}>Log a climb</Text>
        </Press>
      </View>
    </View>
  );
}

type PanelProps = { title: string; climbs: Climb[]; width: number; highlight: string | null };

function MonthPanel({ title, climbs, width, highlight }: PanelProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const gap = width / 8;
  const size = gap * 1.8;

  // Rows of four and three, offset like real T-nuts, so holds always sit on the bolt grid.
  const spots: { x: number; y: number }[] = [];
  for (let row = 0; spots.length < climbs.length; row++) {
    const columns = row % 2 === 0 ? [1, 3, 5, 7] : [2, 4, 6];
    for (const column of columns) spots.push({ x: column * gap, y: gap * (1.5 + row * 2) });
  }
  const height = spots[climbs.length - 1].y + gap * 1.5;

  return (
    <View style={[styles.panel, { borderTopColor: theme.bolt }]}>
      <View style={styles.panelHead}>
        <Text style={[styles.month, { color: theme.ink }]}>{title}</Text>
        <Text style={[styles.bold, { color: theme.soft }]}>{plural(climbs.length, 'hold')}</Text>
      </View>
      <View style={{ height }}>
        <BoltGrid width={width} height={height} gap={gap} />
        {climbs.map((climb, i) => {
          const dimmed = highlight !== null && climb.grade.label !== highlight;
          const popped = highlight !== null && !dimmed;
          const seed = seedFrom(climb.id);
          const tilt = climb.result === 'project' ? 13 : (seed % 13) - 6;
          return (
            <Animated.View
              key={climb.id}
              style={{
                position: 'absolute',
                left: spots[i].x - size / 2,
                top: spots[i].y - size / 2,
                zIndex: popped ? 1 : 0,
                opacity: dimmed ? 0.2 : 1,
                transform: [{ scale: popped && !reduced ? 1.16 : 1 }],
                transitionProperty: ['opacity', 'transform'],
                transitionDuration: 180,
                transitionTimingFunction: EASE_OUT,
              }}
            >
              <Press
                accessibilityLabel={`${climb.grade.label}, ${resultWord[climb.result]}, ${plural(climb.attempts, 'try', 'tries')}`}
                onPress={() => router.push({ pathname: '/climb/[id]', params: { id: climb.id } })}
                style={{ width: size, height: size, alignItems: 'center' }}
              >
                <View style={{ transform: [{ rotate: `${tilt}deg` }] }}>
                  <Hold
                    color={climb.holdColor}
                    difficulty={climb.grade.difficulty}
                    size={size}
                    seed={seed}
                    attempts={climb.attempts}
                    glossy={climb.result === 'flash'}
                  />
                </View>
                <View
                  style={{
                    position: 'absolute',
                    top: size * (0.46 + holdExtent(climb.grade.difficulty).ry * 0.4),
                  }}
                >
                  <GradeTag grade={climb.grade} />
                </View>
              </Press>
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, gap: 2 },
  name: { fontFamily: fonts.display, fontSize: 44, lineHeight: 52 },
  summary: { fontFamily: fonts.body, fontSize: 17 },
  bold: { fontFamily: fonts.bold, fontSize: 15 },
  gyms: { paddingHorizontal: 16, paddingTop: 16, gap: 8 },
  gym: { minHeight: 44, paddingHorizontal: 16, borderRadius: 14, justifyContent: 'center' },
  grades: { paddingHorizontal: 14, paddingTop: 12 },
  grade: {
    alignItems: 'center',
    minWidth: 66,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 14,
  },
  gradeText: { fontFamily: fonts.bold, fontSize: 13 },
  panel: { marginTop: 20, borderTopWidth: 3, paddingTop: 14 },
  panelHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  month: { fontFamily: fonts.display, fontSize: 26 },
  empty: {
    marginTop: 20,
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyTitle: { fontFamily: fonts.display, fontSize: 28, textAlign: 'center' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16 },
  log: { minHeight: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  logText: { fontFamily: fonts.display, fontSize: 24 },
});
