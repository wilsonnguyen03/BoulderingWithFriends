import { StyleSheet, Text, View } from 'react-native';

import type { Person } from '@/data/types';
import { fonts, useTheme } from '@/theme';
import { Avatar } from './avatar';
import { FollowButton } from './follow-button';
import { Press } from './press';

/** `onOpen` is left out while signing up, when there is no wall to go to yet. */
export function PersonRow({ person, onOpen }: { person: Person; onOpen?: () => void }) {
  const theme = useTheme();
  const who = (
    <>
      <Avatar person={person} size={60} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.name, { color: theme.ink }]}>{person.name}</Text>
        <Text style={[styles.text, { color: theme.soft }]}>{person.bio}</Text>
      </View>
    </>
  );
  return (
    <View style={[styles.row, { borderBottomColor: theme.bolt }]}>
      {onOpen ? (
        <Press
          accessibilityLabel={`${person.name}’s wall`}
          onPress={onOpen}
          outerStyle={{ flex: 1 }}
          style={styles.person}
        >
          {who}
        </Press>
      ) : (
        <View style={[styles.person, { flex: 1 }]}>{who}</View>
      )}
      <FollowButton person={person} />
    </View>
  );
}

const styles = StyleSheet.create({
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
