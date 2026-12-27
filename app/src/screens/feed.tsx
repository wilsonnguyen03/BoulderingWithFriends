import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { tick } from '@/components/haptics';
import { Hold } from '@/components/hold';
import { Press } from '@/components/press';
import { SamplePhoto } from '@/components/sample-photo';
import { Stickers } from '@/components/stickers';
import { TAB_BAR_SPACE } from '@/components/tab-bar';
import { useNeedsAccount } from '@/components/use-needs-account';
import { describeDetails } from '@/data/details';
import { timeAgo } from '@/data/period';
import { ME } from '@/data/sample';
import { useStore } from '@/data/store';
import { cheers, type CheerId, type Climb } from '@/data/types';
import { fonts, roomTint, useTheme } from '@/theme';

/** Shared climbs from me and the people I follow, newest first. */
export function Feed() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { allClimbs, following } = useStore();
  const posts = allClimbs.filter(
    (climb) => climb.shared && (climb.personId === ME || following.includes(climb.personId)),
  );

  return (
    <FlatList
      data={posts}
      keyExtractor={(climb) => climb.id}
      renderItem={({ item }) => <Post climb={item} />}
      style={{ flex: 1, backgroundColor: theme.panel }}
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + TAB_BAR_SPACE,
      }}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={[styles.heading, { color: theme.ink }]}>Friends</Text>
          <Press
            onPress={() => router.push('/people')}
            style={[styles.find, { backgroundColor: theme.raised }]}
          >
            <Text style={[styles.bold, { color: theme.ink }]}>Find climbers</Text>
          </Press>
        </View>
      }
      ListEmptyComponent={
        <Text style={[styles.caption, { color: theme.ink, padding: 20 }]}>
          Quiet in here. Follow a few climbers and their sends will turn up.
        </Text>
      }
    />
  );
}

/** A slice of the climber's wall, tinted by the climb, rather than a boxed card. */
function Post({ climb }: { climb: Climb }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { people, gyms } = useStore();
  const [now] = useState(() => Date.now());
  const person = people.find((other) => other.id === climb.personId);
  const gym = gyms.find((other) => other.id === climb.gymId);
  if (!person) return null;

  const { label, difficulty } = climb.grade;
  const headline = {
    flash: `Flashed ${label}`,
    sent: `Sent ${label}`,
    project: `Trying ${label}`,
  }[climb.result];
  const tries =
    climb.attempts === 1
      ? climb.result === 'project'
        ? '1 try'
        : 'First try'
      : `${climb.attempts} tries`;

  const details = describeDetails(climb);

  return (
    <View style={[styles.post, { backgroundColor: roomTint(theme, climb.holdColor) }]}>
      <Press
        accessibilityLabel={`${person.name}’s wall`}
        onPress={() =>
          climb.personId === ME
            ? router.navigate('/')
            : router.push({ pathname: '/climber/[id]', params: { id: person.id } })
        }
        outerStyle={{ alignSelf: 'flex-start' }}
        style={styles.author}
      >
        <Avatar person={person} size={48} />
        <View>
          <Text style={[styles.bold, { color: theme.ink, fontSize: 17 }]}>{person.name}</Text>
          <Text style={[styles.small, { color: theme.ink }]}>
            {timeAgo(climb.date, now)} at {gym?.name}
          </Text>
        </View>
      </Press>

      <Press
        accessibilityLabel={`${headline}. ${tries}${climb.campus ? ', campus' : ''}. ${details} Open climb`}
        onPress={() => router.push({ pathname: '/climb/[id]', params: { id: climb.id } })}
        style={styles.climb}
      >
        <View style={{ transform: [{ rotate: climb.result === 'project' ? '13deg' : '-5deg' }] }}>
          <Hold
            color={climb.holdColor}
            shape={climb.shape}
            difficulty={difficulty}
            size={width * 0.38}
            attempts={climb.attempts}
            glossy={climb.result === 'flash'}
          />
          <Stickers climb={climb} size={width * 0.38} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headline, { color: theme.ink }]}>{headline}</Text>
          <Text style={[styles.small, { color: theme.ink, fontSize: 16 }]}>{tries}</Text>
          {details !== '' && (
            <Text style={[styles.small, { color: theme.ink, fontSize: 16, marginTop: 4 }]}>
              {details}
            </Text>
          )}
        </View>
      </Press>

      {climb.caption && <Text style={[styles.caption, { color: theme.ink }]}>{climb.caption}</Text>}
      {climb.hasPhoto && (
        <View style={{ marginTop: 12 }}>
          <SamplePhoto color={climb.holdColor} width={width - 32} height={width * 0.56} />
        </View>
      )}

      <View style={styles.cheers}>
        {(Object.keys(cheers) as CheerId[]).map((id) => (
          <Cheer key={id} id={id} climb={climb} />
        ))}
      </View>
    </View>
  );
}

function Cheer({ id, climb }: { id: CheerId; climb: Climb }) {
  const theme = useTheme();
  const { account, toggleCheer } = useStore();
  const needsAccount = useNeedsAccount();
  const on = climb.myCheers.includes(id);
  const count = climb.cheers[id];
  const pop = useSharedValue(0);
  // A nod up and back. Springs follow the system's reduce-motion setting by default.
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: -8 * pop.get() }, { rotate: `${-6 * pop.get()}deg` }],
  }));

  const press = () => {
    tick();
    if (!on && account === 'member') {
      pop.set(
        withSequence(
          withSpring(1, { duration: 140, dampingRatio: 1 }),
          withSpring(0, { duration: 420, dampingRatio: 0.4 }),
        ),
      );
    }
    needsAccount(() => toggleCheer(climb.id, id));
  };

  return (
    <Animated.View style={style}>
      <Press
        accessibilityLabel={`${cheers[id]}, ${count}`}
        accessibilityState={{ selected: on }}
        onPress={press}
        style={[styles.cheer, { backgroundColor: on ? theme.ink : theme.raised }]}
      >
        <Text style={[styles.bold, { color: on ? theme.panel : theme.ink }]}>
          {cheers[id]}
          {count > 0 ? ` ${count}` : ''}
        </Text>
      </Press>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  heading: { fontFamily: fonts.display, fontSize: 40, lineHeight: 48 },
  find: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center' },
  bold: { fontFamily: fonts.bold, fontSize: 15 },
  small: { fontFamily: fonts.body, fontSize: 14 },
  post: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 18 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 },
  climb: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headline: { fontFamily: fonts.display, fontSize: 30, lineHeight: 35 },
  caption: { fontFamily: fonts.body, fontSize: 18, lineHeight: 25 },
  cheers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  cheer: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, justifyContent: 'center' },
});
