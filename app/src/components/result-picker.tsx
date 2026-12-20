import { StyleSheet, Text, View } from 'react-native';

import type { Result } from '@/data/types';
import { fonts, useTheme } from '@/theme';
import { Press } from './press';
import { NOT_YET } from './stickers';

const results: { id: Result; label: string }[] = [
  { id: 'flash', label: 'Flashed' },
  { id: 'sent', label: 'Sent' },
  { id: 'project', label: NOT_YET },
];

export function ResultPicker({
  value,
  onChange,
}: {
  value: Result;
  onChange: (next: Result) => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.results, { backgroundColor: theme.raised }]}>
      {results.map(({ id, label }) => (
        <Press
          key={id}
          accessibilityState={{ selected: value === id }}
          onPress={() => onChange(id)}
          outerStyle={{ flex: 1 }}
          style={[styles.result, value === id && { backgroundColor: theme.ink }]}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[styles.text, { color: value === id ? theme.panel : theme.ink }]}
          >
            {label}
          </Text>
        </Press>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  results: { flexDirection: 'row', borderRadius: 18, padding: 4 },
  result: { minHeight: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: fonts.bold, fontSize: 16 },
});
