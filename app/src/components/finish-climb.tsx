import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Climb } from '@/data/types';
import { fonts, useTheme } from '@/theme';
import { tick } from './haptics';
import { Icon } from './icon';
import { Press } from './press';
import { NOT_YET } from './stickers';

const MOST_TRIES = 999;

type Props = {
  climb: Climb;
  onSent: (totalTries: number) => void;
  onStillTrying: (totalTries: number) => void;
};

/** For going back to a climb that has not gone yet: update the tries, or finish it. */
export function FinishClimb({ climb, onSent, onStillTrying }: Props) {
  const theme = useTheme();
  // Being back here means at least one more go than last time.
  const least = climb.attempts + 1;
  const [picked, setPicked] = useState(least);
  const total = Math.max(least, picked);

  const change = (by: number) => {
    const next = Math.min(MOST_TRIES, Math.max(least, total + by));
    if (next === total) return;
    tick();
    setPicked(next);
  };

  return (
    <View style={styles.panel}>
      <View style={styles.row}>
        <Text style={[styles.tries, { color: theme.ink }]}>{total} tries in total</Text>
        <Press
          accessibilityLabel="One fewer try"
          accessibilityState={{ disabled: total === least }}
          onPress={() => change(-1)}
          style={[
            styles.stepper,
            { backgroundColor: theme.raised, opacity: total === least ? 0.5 : 1 },
          ]}
        >
          <Icon name="minus" color={theme.ink} />
        </Press>
        <Press
          accessibilityLabel="One more try"
          onPress={() => change(1)}
          style={[styles.stepper, { backgroundColor: theme.raised }]}
        >
          <Icon name="plus" color={theme.ink} />
        </Press>
      </View>
      <View style={styles.row}>
        <Press
          outerStyle={{ flex: 1 }}
          onPress={() => {
            tick();
            onStillTrying(total);
          }}
          style={[styles.button, { backgroundColor: theme.raised }]}
        >
          <Text style={[styles.buttonText, { color: theme.ink }]}>
            Still {NOT_YET.toLowerCase()}
          </Text>
        </Press>
        <Press
          outerStyle={{ flex: 1 }}
          onPress={() => onSent(total)}
          style={[styles.button, { backgroundColor: theme.ink }]}
        >
          <Text style={[styles.buttonText, { color: theme.panel }]}>Sent it!</Text>
        </Press>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { alignSelf: 'stretch', gap: 10, marginTop: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tries: { fontFamily: fonts.display, fontSize: 24, flex: 1 },
  stepper: {
    width: 50,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: { minHeight: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontFamily: fonts.display, fontSize: 20 },
});
