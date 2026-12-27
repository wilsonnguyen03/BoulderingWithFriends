import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GymList } from '@/components/gym-list';
import { fonts, useTheme } from '@/theme';

export function GymPicker() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={{ backgroundColor: theme.panel }}
      contentContainerStyle={[
        styles.body,
        { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 },
      ]}
    >
      <Text style={[styles.title, { color: theme.ink }]}>Where are you climbing?</Text>
      <GymList onPick={() => router.back()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 16, gap: 12 },
  title: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, marginBottom: 6 },
});
