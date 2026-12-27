import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { fonts, holdColorIds, holdColors, useTheme, type HoldColorId } from '@/theme';
import { tick } from './haptics';
import { Press } from './press';

type Props = {
  value: HoldColorId;
  onChange: (color: HoldColorId) => void;
  /** What the colour is for, read out after its name. */
  noun?: string;
};

export function ColorRow({ value, onChange, noun = 'holds' }: Props) {
  const theme = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={styles.row}
      contentContainerStyle={styles.content}
    >
      {holdColorIds.map((id) => {
        const selected = id === value;
        return (
          <Press
            key={id}
            accessibilityLabel={`${holdColors[id].name} ${noun}`}
            accessibilityState={{ selected }}
            onPress={() => {
              tick();
              onChange(id);
            }}
            style={[
              styles.color,
              { backgroundColor: selected ? holdColors[id].face : theme.raised },
            ]}
          >
            {!selected && (
              <View
                style={[
                  styles.dot,
                  { backgroundColor: holdColors[id].face, borderColor: theme.soft },
                ]}
              />
            )}
            <Text style={[styles.text, { color: selected ? holdColors[id].on : theme.ink }]}>
              {holdColors[id].name}
            </Text>
          </Press>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexGrow: 0, flexShrink: 0 },
  content: { paddingHorizontal: 14, gap: 4, flexGrow: 1, justifyContent: 'center' },
  color: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 44,
    paddingHorizontal: 13,
    borderRadius: 14,
  },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1 },
  text: { fontFamily: fonts.bold, fontSize: 13 },
});
