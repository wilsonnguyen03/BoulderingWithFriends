import { StyleSheet, Text, View } from 'react-native';

import {
  climbStyleIds,
  climbStyles,
  feelIds,
  feels,
  type ClimbStyle,
  type Details,
} from '@/data/details';
import { fonts, useTheme } from '@/theme';
import { tick } from './haptics';
import { Press } from './press';

type Props = { value: Details; gradeLabel: string; onChange: (next: Details) => void };

/** Optional extras about a climb. Tapping a chosen answer again clears it. */
export function DetailsFields({ value, gradeLabel, onChange }: Props) {
  const theme = useTheme();
  const { styles: chosen, feel } = value;

  const toggleStyle = (id: ClimbStyle) =>
    onChange({
      ...value,
      styles: chosen.includes(id) ? chosen.filter((other) => other !== id) : [...chosen, id],
    });

  const chip = (label: string, on: boolean, onPress: () => void) => (
    <Press
      key={label}
      accessibilityState={{ selected: on }}
      onPress={() => {
        tick();
        onPress();
      }}
      style={[styles.chip, { backgroundColor: on ? theme.ink : theme.raised }]}
    >
      <Text style={[styles.chipText, { color: on ? theme.panel : theme.ink }]}>{label}</Text>
    </Press>
  );

  return (
    <View style={styles.fields}>
      <Text style={[styles.question, { color: theme.ink }]}>What kind of climb?</Text>
      <View style={styles.chips}>
        {climbStyleIds.map((id) =>
          chip(climbStyles[id], chosen.includes(id), () => toggleStyle(id)),
        )}
      </View>
      <Text style={[styles.question, { color: theme.ink }]}>How hard for {gradeLabel}?</Text>
      <View style={styles.chips}>
        {feelIds.map((id) =>
          chip(feels[id], feel === id, () =>
            onChange({ ...value, feel: feel === id ? undefined : id }),
          ),
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fields: { gap: 8 },
  question: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 14, justifyContent: 'center' },
  chipText: { fontFamily: fonts.bold, fontSize: 15 },
});
