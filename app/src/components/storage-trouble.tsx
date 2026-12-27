import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fonts, holdColors, useTheme } from '@/theme';
import { BigButton } from './form';
import { Hold } from './hold';
import { Press } from './press';

/** Shown instead of the app, because carrying on could write over climbs that are still there. */
export function CannotOpen({ onRetry }: { onRetry: () => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.screen, { backgroundColor: theme.panel }]}>
      <Hold color="grey" shape={{ family: 'sloper', seed: 4 }} difficulty={0.6} size={140} />
      <Text style={[styles.title, { color: theme.ink }]}>Your climbs won’t open</Text>
      <Text style={[styles.text, { color: theme.ink }]}>
        Nothing has been deleted. Try again, or restart your phone if it keeps happening.
      </Text>
      <View style={{ alignSelf: 'stretch' }}>
        <BigButton label="Try again" onPress={onRetry} />
      </View>
    </View>
  );
}

/** Stays up until the latest changes are really on the phone. */
export function NotSaved({ onRetry }: { onRetry: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="alert"
      style={[styles.banner, { top: insets.top + 8, backgroundColor: holdColors.red.side }]}
    >
      <Text style={[styles.bannerText, { color: holdColors.red.on }]}>
        Your last change isn’t saved. Your phone may be full.
      </Text>
      <Press onPress={onRetry} style={styles.retry}>
        <Text style={[styles.retryText, { color: holdColors.red.on }]}>Try again</Text>
      </Press>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
  title: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, textAlign: 'center' },
  text: { fontFamily: fonts.body, fontSize: 17, lineHeight: 24, textAlign: 'center' },
  banner: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 18,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
  },
  bannerText: { flex: 1, fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
  retry: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' },
  retryText: { fontFamily: fonts.bold, fontSize: 15, textDecorationLine: 'underline' },
});
