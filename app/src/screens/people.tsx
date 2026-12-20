import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { PersonRow } from '@/components/person-row';
import { Press } from '@/components/press';
import { ME } from '@/data/sample';
import { useStore } from '@/data/store';
import { fonts, useTheme } from '@/theme';

export function People() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { people } = useStore();

  return (
    <ScrollView
      style={{ backgroundColor: theme.panel }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }}
    >
      <Press
        accessibilityLabel="Back"
        onPress={() => router.back()}
        outerStyle={{ alignSelf: 'flex-start' }}
        style={styles.back}
      >
        <Icon name="left" color={theme.ink} />
      </Press>
      <Text style={[styles.heading, { color: theme.ink }]}>Climbers</Text>
      {people
        .filter((person) => person.id !== ME)
        .map((person) => (
          <PersonRow
            key={person.id}
            person={person}
            onOpen={() => router.push({ pathname: '/climber/[id]', params: { id: person.id } })}
          />
        ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  back: { width: 44, height: 44, marginLeft: 10, alignItems: 'center', justifyContent: 'center' },
  heading: { fontFamily: fonts.display, fontSize: 40, lineHeight: 48, paddingHorizontal: 16 },
});
