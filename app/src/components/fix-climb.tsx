import { StyleSheet, Text, View } from 'react-native';

import { difficultyAt } from '@/data/grades';
import { withAttempts, withResult, type Outcome } from '@/data/outcome';
import { useStore } from '@/data/store';
import type { Climb, Gym, GradeStep } from '@/data/types';
import { fonts, useTheme } from '@/theme';
import { ColorRow } from './color-row';
import { tick } from './haptics';
import { Hold } from './hold';
import { pickShape } from './hold-shape';
import { Icon } from './icon';
import { Press } from './press';
import { ResultPicker } from './result-picker';
import { CAMPUS } from './stickers';

/** Corrects a climb that was logged wrong. It keeps its day, unlike finishing a "Not yet". */
export function FixClimb({ climb, gym }: { climb: Climb; gym?: Gym }) {
  const theme = useTheme();
  const { updateClimb } = useStore();
  const { grade, result, attempts, campus, holdColor, notYet } = climb;

  const setGrade = (step: GradeStep, index: number) => {
    if (!gym) return;
    const difficulty = difficultyAt(index, gym.steps.length);
    const matched = gym.holdsMatchGrade || holdColor === grade.colorId;
    tick();
    updateClimb(climb.id, {
      grade: { ...step, difficulty },
      holdColor: !gym.rock && step.colorId && matched ? step.colorId : holdColor,
      shape: pickShape(difficulty, climb.shape.seed),
    });
  };
  const setOutcome = (next: Outcome) => {
    if (next.result === result && next.attempts === attempts) return;
    tick();
    updateClimb(climb.id, next);
  };
  // A climb finished on a later visit took at least one more try than it had before.
  const least = notYet ? notYet.attempts + 1 : 1;
  const asksHoldColor = gym && !gym.rock && !(gym.holdsMatchGrade && grade.colorId);

  return (
    <>
      {gym && (
        <>
          <Text style={[styles.question, { color: theme.ink }]}>Grade</Text>
          <View style={styles.grades}>
            {gym.steps.map((step, i) => {
              const selected = step.id === grade.id && step.label === grade.label;
              const difficulty = difficultyAt(i, gym.steps.length);
              return (
                <Press
                  key={step.id}
                  accessibilityLabel={`Grade ${step.label}`}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    if (!selected) setGrade(step, i);
                  }}
                  style={[
                    styles.grade,
                    {
                      backgroundColor: theme.raised,
                      borderColor: selected ? theme.ink : theme.raised,
                    },
                  ]}
                >
                  <Hold
                    color={gym.rock ?? step.colorId ?? holdColor}
                    shape={pickShape(difficulty, climb.shape.seed)}
                    difficulty={difficulty}
                    size={30}
                    bolt={false}
                    texture={false}
                  />
                  <Text style={[styles.bold, { color: theme.ink }]}>{step.label}</Text>
                </Press>
              );
            })}
          </View>
        </>
      )}
      {asksHoldColor && (
        <>
          <Text style={[styles.question, { color: theme.ink }]}>Hold colour</Text>
          <View style={{ marginHorizontal: -24 }}>
            <ColorRow
              value={holdColor}
              onChange={(color) => updateClimb(climb.id, { holdColor: color })}
            />
          </View>
        </>
      )}
      <Text style={[styles.question, { color: theme.ink }]}>Result</Text>
      {/* A finished "Not yet" has its own way back, which also restores the old day. */}
      {!notYet && (
        <ResultPicker
          value={result}
          onChange={(next) => setOutcome(withResult({ result, attempts }, next))}
        />
      )}
      <View style={styles.tries}>
        <Text style={[styles.triesText, { color: theme.ink }]}>
          {attempts} {attempts === 1 ? 'try' : 'tries'}
        </Text>
        <Press
          accessibilityRole="switch"
          accessibilityLabel="Campus, no feet"
          accessibilityState={{ checked: campus }}
          onPress={() => {
            tick();
            updateClimb(climb.id, { campus: !campus });
          }}
          style={[styles.campus, { backgroundColor: campus ? theme.ink : theme.raised }]}
        >
          <Text style={[styles.bold, { color: campus ? theme.panel : theme.ink }]}>{CAMPUS}</Text>
        </Press>
        <Press
          accessibilityLabel="One fewer try"
          onPress={() => setOutcome(withAttempts({ result, attempts }, attempts - 1, least))}
          style={[styles.stepper, { backgroundColor: theme.raised }]}
        >
          <Icon name="minus" color={theme.ink} />
        </Press>
        <Press
          accessibilityLabel="One more try"
          onPress={() => setOutcome(withAttempts({ result, attempts }, attempts + 1, least))}
          style={[styles.stepper, { backgroundColor: theme.raised }]}
        >
          <Icon name="plus" color={theme.ink} />
        </Press>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  question: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, marginTop: 4 },
  bold: { fontFamily: fonts.bold, fontSize: 15 },
  grades: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  grade: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 46,
    paddingLeft: 6,
    paddingRight: 12,
    borderRadius: 14,
    borderWidth: 2,
  },
  tries: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  triesText: { fontFamily: fonts.display, fontSize: 24, flex: 1 },
  campus: { minHeight: 46, paddingHorizontal: 13, borderRadius: 16, justifyContent: 'center' },
  stepper: {
    width: 50,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
