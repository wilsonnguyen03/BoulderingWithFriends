import { StyleSheet, Text } from 'react-native';

import { useStore } from '@/data/store';
import type { Person } from '@/data/types';
import { fonts, useTheme } from '@/theme';
import { tick } from './haptics';
import { Press } from './press';
import { useNeedsAccount } from './use-needs-account';

export function FollowButton({ person }: { person: Person }) {
  const theme = useTheme();
  const { following, toggleFollow } = useStore();
  const needsAccount = useNeedsAccount();
  const on = following.includes(person.id);
  return (
    <Press
      accessibilityLabel={on ? `Unfollow ${person.name}` : `Follow ${person.name}`}
      onPress={() => {
        tick();
        needsAccount(() => toggleFollow(person.id));
      }}
      style={[
        styles.button,
        { borderColor: theme.ink, backgroundColor: on ? 'transparent' : theme.ink },
      ]}
    >
      <Text style={[styles.text, { color: on ? theme.ink : theme.panel }]}>
        {on ? 'Following' : 'Follow'}
      </Text>
    </Press>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    minWidth: 100,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { fontFamily: fonts.bold, fontSize: 15 },
});
