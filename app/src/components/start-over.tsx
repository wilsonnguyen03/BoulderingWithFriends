import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useStore } from '@/data/store';
import { fonts, holdColors, useTheme } from '@/theme';
import { Press } from './press';
import { TextLink } from './form';

/** Wipes the phone and goes back to the welcome screen. Asks once. */
export function StartOver() {
  const theme = useTheme();
  const { startOver } = useStore();
  const [asking, setAsking] = useState(false);
  if (!asking) return <TextLink label="Start over" onPress={() => setAsking(true)} />;
  return (
    <View style={styles.box}>
      <Text style={[styles.text, { color: theme.ink }]}>
        Erase your climbs, places and profile from this phone? You can’t get them back.
      </Text>
      <View style={styles.choices}>
        <Press
          outerStyle={{ flex: 1 }}
          onPress={() => setAsking(false)}
          style={[styles.choice, { backgroundColor: theme.raised }]}
        >
          <Text style={[styles.label, { color: theme.ink }]}>Keep them</Text>
        </Press>
        <Press
          outerStyle={{ flex: 1 }}
          accessibilityLabel="Erase everything for good"
          onPress={startOver}
          style={[styles.choice, { backgroundColor: holdColors.red.side }]}
        >
          <Text style={[styles.label, { color: holdColors.red.on }]}>Erase</Text>
        </Press>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 10, paddingHorizontal: 16, paddingTop: 12 },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, textAlign: 'center' },
  choices: { flexDirection: 'row', gap: 8 },
  choice: { minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.bold, fontSize: 16 },
});
