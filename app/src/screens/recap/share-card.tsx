import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View, type ViewInstance } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { HoldField } from '@/components/hold-field';
import { Press } from '@/components/press';
import { months } from '@/data/period';
import { fonts, holdColors } from '@/theme';
import { Pop } from './pop';
import type { SlideProps } from './slides';

const INK = holdColors.white.on;

/** The last slide: a card that becomes the shared image. Totals only, so no private climb leaks. */
export function ShareCard({ recap, person, width, height }: SlideProps) {
  const card = useRef<ViewInstance>(null);
  const [status, setStatus] = useState<'idle' | 'busy' | 'failed'>('idle');

  const cardHeight = Math.min(height - 100, (width - 40) * 1.6);
  const inner = width - 40 - 36;
  const room = cardHeight - 290;
  const columns = Math.max(
    6,
    Math.ceil(Math.sqrt((recap.climbs.length * inner * 0.86) / Math.max(room, 90))),
  );
  const stats = [
    [recap.climbs.length, 'climbs'],
    [recap.flashes.length, recap.flashes.length === 1 ? 'flash' : 'flashes'],
    [recap.days, recap.days === 1 ? 'day' : 'days'],
  ] as const;

  const share = async () => {
    if (status === 'busy') return;
    setStatus('busy');
    try {
      const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png' });
      setStatus('idle');
    } catch {
      setStatus('failed');
    }
  };

  return (
    <View style={{ flex: 1, paddingHorizontal: 20 }} pointerEvents="box-none">
      <Pop from={height * 0.5} spin={-6}>
        {/* collapsable keeps Android from optimising away the view being captured. */}
        <View ref={card} collapsable={false} style={[styles.card, { height: cardHeight }]}>
          <View>
            <Text allowFontScaling={false} style={styles.title}>
              {person.name}’s {recap.year}
            </Text>
            <Text allowFontScaling={false} style={styles.text}>
              Peak month: {months[recap.busiest]}. Home wall: {recap.places[0].gym.name}.
            </Text>
          </View>
          <HoldField climbs={recap.climbs} columns={columns} width={inner} background="white" />
          <View>
            <View style={styles.stats}>
              {stats.map(([value, label]) => (
                <View key={label}>
                  <Text allowFontScaling={false} style={styles.value}>
                    {value}
                  </Text>
                  <Text allowFontScaling={false} style={styles.text}>
                    {label}
                  </Text>
                </View>
              ))}
            </View>
            <Text allowFontScaling={false} style={styles.brand}>
              BouldR
            </Text>
          </View>
        </View>
      </Pop>
      <View style={styles.action} pointerEvents="box-none">
        {Platform.OS === 'web' ? (
          <Text style={[styles.text, { textAlign: 'center' }]}>
            Open on your phone to share this.
          </Text>
        ) : (
          <Press
            onPress={share}
            accessibilityState={{ busy: status === 'busy' }}
            style={styles.button}
          >
            <Text style={styles.buttonText}>
              {status === 'busy' ? 'Making the image' : 'Share my year'}
            </Text>
          </Press>
        )}
        {status === 'failed' && (
          <Text style={[styles.text, { textAlign: 'center' }]}>
            The image didn’t save. Tap to try again.
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    justifyContent: 'space-between',
    padding: 18,
    borderRadius: 26,
    backgroundColor: '#F3F7F8',
  },
  title: { fontFamily: fonts.display, fontSize: 40, lineHeight: 46, color: INK },
  text: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21, color: INK },
  stats: { flexDirection: 'row', justifyContent: 'space-between' },
  value: { fontFamily: fonts.display, fontSize: 46, lineHeight: 50, color: INK },
  brand: { fontFamily: fonts.display, fontSize: 18, marginTop: 10, color: INK },
  action: { flex: 1, justifyContent: 'center', gap: 6 },
  button: {
    minHeight: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: INK,
  },
  buttonText: { fontFamily: fonts.display, fontSize: 22, color: '#F3F7F8' },
});
