import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { FollowButton } from '@/components/follow-button';
import { Icon } from '@/components/icon';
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
          <View key={person.id} style={[styles.row, { borderBottomColor: theme.bolt }]}>
            <Press
              accessibilityLabel={`${person.name}’s wall`}
              onPress={() => router.push({ pathname: '/climber/[id]', params: { id: person.id } })}
              outerStyle={{ flex: 1 }}
              style={styles.person}
            >
              <Avatar person={person} size={60} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: theme.ink }]}>{person.name}</Text>
                <Text style={[styles.text, { color: theme.soft }]}>{person.bio}</Text>
              </View>
            </Press>
            <FollowButton person={person} />
          </View>
        ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  back: { width: 44, height: 44, marginLeft: 10, alignItems: 'center', justifyContent: 'center' },
  heading: { fontFamily: fonts.display, fontSize: 40, lineHeight: 48, paddingHorizontal: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 2,
  },
  person: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontFamily: fonts.display, fontSize: 21 },
  text: { fontFamily: fonts.body, fontSize: 15 },
});
