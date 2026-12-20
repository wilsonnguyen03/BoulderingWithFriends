import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Hold } from '@/components/hold';
import { scaleShapes, seedFrom } from '@/components/hold-shape';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { difficultyAt, MAX_STEPS, MIN_STEPS, newId, presets } from '@/data/grades';
import { useStore } from '@/data/store';
import type { GradeStep } from '@/data/types';
import { fonts, holdColorIds, holdColors, rockIds, useTheme, type HoldColorId } from '@/theme';

const NEW_GRADE = 'New grade';

export function GradeEditor({ id }: { id: string }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { gyms, updateGym } = useStore();
  const [open, setOpen] = useState<string | null>(null); // the step whose colours are showing
  const gym = gyms.find((other) => other.id === id);
  if (!gym) return null;

  const { steps } = gym;
  const shapes = scaleShapes(steps.length, seedFrom(gym.id));
  const setSteps = (next: GradeStep[]) => updateGym(id, { steps: next });
  const change = (stepId: string, patch: Partial<GradeStep>) =>
    setSteps(steps.map((step) => (step.id === stepId ? { ...step, ...patch } : step)));
  const move = (from: number, to: number) => {
    const next = [...steps];
    next.splice(to, 0, ...next.splice(from, 1));
    setSteps(next);
  };
  const recolour = (step: GradeStep, colorId: HoldColorId | undefined) => {
    // Rename along with the colour, unless the gym has its own word for this grade.
    const autoNamed =
      step.label === NEW_GRADE || (step.colorId && step.label === holdColors[step.colorId].name);
    change(step.id, {
      colorId,
      label: colorId && autoNamed ? holdColors[colorId].name : step.label,
    });
    setOpen(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.panel }}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.body, { paddingTop: insets.top + 16 }]}
      >
        <TextInput
          value={gym.name}
          onChangeText={(name) => updateGym(id, { name })}
          onBlur={() => {
            if (!gym.name.trim()) updateGym(id, { name: 'My gym' });
          }}
          accessibilityLabel="Place name"
          selectTextOnFocus
          style={[styles.title, { color: theme.ink, borderBottomColor: theme.bolt }]}
        />

        <View style={styles.wrap}>
          {([undefined, ...rockIds] as const).map((rock) => {
            const selected = gym.rock === rock;
            return (
              <Press
                key={rock ?? 'gym'}
                accessibilityLabel={rock ? `Outdoors on ${holdColors[rock].name}` : 'Indoor gym'}
                accessibilityState={{ selected }}
                onPress={() => updateGym(id, { rock })}
                style={[styles.preset, { backgroundColor: selected ? theme.ink : theme.raised }]}
              >
                <Text style={[styles.bold, { color: selected ? theme.panel : theme.ink }]}>
                  {rock ? holdColors[rock].name : 'Indoor gym'}
                </Text>
              </Press>
            );
          })}
        </View>

        <Text style={[styles.text, { color: theme.ink }]}>
          Start from a common scale, then change anything.
        </Text>
        <View style={styles.wrap}>
          {Object.values(presets).map((preset) => (
            <Press
              key={preset.name}
              accessibilityLabel={`Replace these grades with ${preset.name}`}
              onPress={() => setSteps(preset.steps())}
              style={[styles.preset, { backgroundColor: theme.raised }]}
            >
              <Text style={[styles.bold, { color: theme.ink }]}>{preset.name}</Text>
            </Press>
          ))}
        </View>

        {!gym.rock && steps.every((step) => step.colorId) && (
          <View style={styles.match}>
            <Text style={[styles.text, { color: theme.ink, flex: 1 }]}>
              Holds are the same colour as the grade. Turn off if your gym tags grades separately.
            </Text>
            <Switch
              accessibilityLabel="Holds are the same colour as the grade"
              value={gym.holdsMatchGrade}
              onValueChange={(holdsMatchGrade) => updateGym(id, { holdsMatchGrade })}
              trackColor={{ true: holdColors.green.side, false: theme.soft }}
            />
          </View>
        )}

        <Text style={[styles.heading, { color: theme.ink }]}>Easiest</Text>
        {steps.map((step, i) => (
          <View key={step.id} style={[styles.step, { backgroundColor: theme.raised }]}>
            <View style={styles.line}>
              <Press
                accessibilityLabel={`Change colour of ${step.label}. Now ${step.colorId ? holdColors[step.colorId].name : 'no colour'}`}
                onPress={() => setOpen(open === step.id ? null : step.id)}
              >
                <Hold
                  color={step.colorId ?? gym.rock ?? 'grey'}
                  difficulty={difficultyAt(i, steps.length)}
                  size={52}
                  shape={shapes[i]}
                  bolt={false}
                />
              </Press>
              <TextInput
                value={step.label}
                onChangeText={(label) => change(step.id, { label })}
                onBlur={() => {
                  if (!step.label.trim()) change(step.id, { label: `Grade ${i + 1}` });
                }}
                accessibilityLabel={`Name of grade ${i + 1}`}
                maxLength={12}
                selectTextOnFocus
                style={[styles.input, { color: theme.ink }]}
              />
              <RowButton
                icon="up"
                label={`Make ${step.label} easier`}
                disabled={i === 0}
                onPress={() => move(i, i - 1)}
              />
              <RowButton
                icon="down"
                label={`Make ${step.label} harder`}
                disabled={i === steps.length - 1}
                onPress={() => move(i, i + 1)}
              />
              <RowButton
                icon="close"
                label={`Remove ${step.label}`}
                disabled={steps.length <= MIN_STEPS}
                onPress={() => setSteps(steps.filter((other) => other.id !== step.id))}
              />
            </View>
            {open === step.id && (
              <View style={[styles.wrap, { paddingBottom: 12 }]}>
                {holdColorIds.map((colorId) => (
                  <Press
                    key={colorId}
                    onPress={() => recolour(step, colorId)}
                    style={[styles.color, { backgroundColor: holdColors[colorId].face }]}
                  >
                    <Text style={[styles.bold, { color: holdColors[colorId].on }]}>
                      {holdColors[colorId].name}
                    </Text>
                  </Press>
                ))}
                <Press
                  onPress={() => recolour(step, undefined)}
                  style={[styles.color, { backgroundColor: theme.panel }]}
                >
                  <Text style={[styles.bold, { color: theme.ink }]}>No colour</Text>
                </Press>
              </View>
            )}
          </View>
        ))}
        <Text style={[styles.heading, { color: theme.ink }]}>Hardest</Text>

        {steps.length < MAX_STEPS && (
          <Press
            onPress={() => setSteps([...steps, { id: newId('step'), label: NEW_GRADE }])}
            style={[styles.add, { borderColor: theme.ink }]}
          >
            <Text style={[styles.bold, { color: theme.ink }]}>Add a harder grade</Text>
          </Press>
        )}
      </ScrollView>
      <View
        style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 12) }}
      >
        <Press onPress={() => router.back()} style={[styles.done, { backgroundColor: theme.ink }]}>
          <Text style={[styles.doneText, { color: theme.panel }]}>Done</Text>
        </Press>
      </View>
    </View>
  );
}

type RowButtonProps = {
  icon: 'up' | 'down' | 'close';
  label: string;
  disabled: boolean;
  onPress: () => void;
};

function RowButton({ icon, label, disabled, onPress }: RowButtonProps) {
  const theme = useTheme();
  return (
    <Press
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={styles.rowButton}
    >
      <Icon name={icon} size={22} color={disabled ? theme.bolt : theme.ink} />
    </Press>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 16, paddingBottom: 24, gap: 10 },
  title: { fontFamily: fonts.display, fontSize: 32, paddingVertical: 4, borderBottomWidth: 3 },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
  bold: { fontFamily: fonts.bold, fontSize: 15 },
  heading: { fontFamily: fonts.display, fontSize: 18, marginTop: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  preset: { minHeight: 44, paddingHorizontal: 16, borderRadius: 14, justifyContent: 'center' },
  match: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4 },
  step: { borderRadius: 14, paddingHorizontal: 8 },
  line: { flexDirection: 'row', alignItems: 'center' },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 56,
    paddingHorizontal: 10,
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  rowButton: { width: 44, height: 52, alignItems: 'center', justifyContent: 'center' },
  color: { minHeight: 44, paddingHorizontal: 14, borderRadius: 12, justifyContent: 'center' },
  add: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  done: { minHeight: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
  doneText: { fontFamily: fonts.display, fontSize: 22 },
});
