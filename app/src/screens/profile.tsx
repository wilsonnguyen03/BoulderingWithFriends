import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { ClimbWall } from '@/components/climb-wall';
import { FollowButton } from '@/components/follow-button';
import { tick } from '@/components/haptics';
import { Hold } from '@/components/hold';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { StartOver } from '@/components/start-over';
import { TAB_BAR_SPACE } from '@/components/tab-bar';
import { RECAP_MINIMUM, recapYear } from '@/data/recap';
import { periodRange, periods, type Period } from '@/data/period';
import { ME } from '@/data/sample';
import { useStore } from '@/data/store';
import type { Climb } from '@/data/types';
import { fonts, holdColors, useTheme } from '@/theme';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Someone's wall: every climb they logged in the chosen day, week or month. */
export function Profile({ personId }: { personId: string }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { account, allClimbs, gyms, people, following, setCurrentGym } = useStore();
  const [period, setPeriod] = useState<Period>('week');
  const [back, setBack] = useState(0);
  const [gymId, setGymId] = useState<string | null>(null); // null shows every place
  const [grade, setGrade] = useState<string | null>(null);

  const person = people.find((other) => other.id === personId);
  if (!person) return null;
  const mine = personId === ME;

  // Friends only ever see climbs that were shared.
  const all = allClimbs.filter((climb) => climb.personId === personId && (mine || climb.shared));
  const { start, end, title } = periodRange(period, back, new Date());
  const inPeriod = all.filter(
    (climb) => climb.date >= start.getTime() && climb.date < end.getTime(),
  );
  const hasEarlier = all.some((climb) => climb.date < start.getTime());

  const places = gyms.filter((gym) => all.some((climb) => climb.gymId === gym.id));
  const gym = places.find((other) => other.id === gymId);
  const shown = gym ? inPeriod.filter((climb) => climb.gymId === gym.id) : inPeriod;
  const sends = shown.filter((climb) => climb.result !== 'project').length;
  const notYet = shown.length - sends;
  const flashes = shown.filter((climb) => climb.result === 'flash').length;

  // Grades only mean something within one place, so this row waits until one is chosen.
  const byGrade = new Map<string, { climb: Climb; count: number }>();
  if (gym) {
    for (const climb of shown) {
      const entry = byGrade.get(climb.grade.label);
      byGrade.set(climb.grade.label, {
        climb: entry?.climb ?? climb,
        count: (entry?.count ?? 0) + 1,
      });
    }
  }
  const grades = [...byGrade.values()].sort(
    (a, b) => a.climb.grade.difficulty - b.climb.grade.difficulty,
  );

  const year = recapYear(new Date());
  const hasRecap =
    mine &&
    all.filter((climb) => new Date(climb.date).getFullYear() === year).length >= RECAP_MINIMUM;

  const choosePeriod = (next: Period) => {
    tick();
    setPeriod(next);
    setBack(0);
    setGrade(null);
  };
  const shift = (by: number) => {
    tick();
    setBack(back + by);
    setGrade(null);
  };
  const choosePlace = (id: string | null) => {
    tick();
    setGymId(id);
    setGrade(null);
    if (id && mine) setCurrentGym(id); // Logging from here starts at the place you are looking at.
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.panel }}
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + (mine ? TAB_BAR_SPACE : 24),
      }}
    >
      {!mine && (
        <Press
          accessibilityLabel="Back"
          onPress={() => router.back()}
          outerStyle={{ alignSelf: 'flex-start' }}
          style={styles.back}
        >
          <Icon name="left" color={theme.ink} />
        </Press>
      )}
      <View style={styles.header}>
        <Avatar person={person} size={84} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, { color: theme.ink }]}>{person.name}</Text>
          {person.handle && (
            <Text style={[styles.bold, { color: theme.ink }]}>@{person.handle}</Text>
          )}
          {person.bio !== '' && (
            <Text style={[styles.text, { color: theme.ink }]}>{person.bio}</Text>
          )}
          {mine && (
            <Press
              onPress={() => router.push('/people')}
              hitSlop={8}
              outerStyle={{ alignSelf: 'flex-start' }}
              style={styles.following}
            >
              <Text style={[styles.link, { color: theme.ink }]}>Following {following.length}</Text>
            </Press>
          )}
        </View>
        {!mine && <FollowButton person={person} />}
      </View>

      {mine && account === 'guest' && all.length > 0 && (
        <Press onPress={() => router.push('/sign-up')} style={styles.recap}>
          <Text style={styles.recapText}>Back up with an account</Text>
          <Icon name="right" color={holdColors.yellow.on} />
        </Press>
      )}
      {hasRecap && (
        <Press onPress={() => router.push('/recap')} style={styles.recap}>
          <Text style={styles.recapText}>Your {year} on the wall</Text>
          <Icon name="right" color={holdColors.yellow.on} />
        </Press>
      )}

      <View style={[styles.periods, { backgroundColor: theme.raised }]}>
        {(Object.keys(periods) as Period[]).map((id) => {
          const selected = id === period;
          return (
            <Press
              key={id}
              accessibilityState={{ selected }}
              onPress={() => choosePeriod(id)}
              outerStyle={{ flex: 1 }}
              style={[styles.period, selected && { backgroundColor: theme.ink }]}
            >
              <Text style={[styles.bold, { color: selected ? theme.panel : theme.ink }]}>
                {periods[id]}
              </Text>
            </Press>
          );
        })}
      </View>

      {places.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.places}
        >
          {[{ id: null, name: 'Everywhere' }, ...places].map((option) => {
            const selected = option.id === (gym?.id ?? null);
            return (
              <Press
                key={option.id ?? 'all'}
                accessibilityState={{ selected }}
                onPress={() => choosePlace(option.id)}
                style={[
                  styles.place,
                  {
                    backgroundColor: theme.raised,
                    borderColor: selected ? theme.ink : theme.raised,
                  },
                ]}
              >
                <Text style={[styles.bold, { color: theme.ink }]}>{option.name}</Text>
              </Press>
            );
          })}
        </ScrollView>
      )}

      <View style={[styles.wallHead, { borderTopColor: theme.bolt }]}>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.title, { color: theme.ink }]}>
            {title}
          </Text>
          <Text style={[styles.text, { color: theme.ink }]}>
            {shown.length === 0
              ? 'No climbs'
              : `${plural(sends, 'send')}, ${plural(flashes, 'flash', 'flashes')}${notYet ? `, ${notYet} not yet` : ''}`}
          </Text>
        </View>
        <Press
          accessibilityLabel={`Earlier ${period}`}
          accessibilityState={{ disabled: !hasEarlier }}
          disabled={!hasEarlier}
          onPress={() => shift(1)}
          style={[styles.arrow, { backgroundColor: theme.raised }]}
        >
          <Icon name="left" color={hasEarlier ? theme.ink : theme.bolt} />
        </Press>
        <Press
          accessibilityLabel={`Later ${period}`}
          accessibilityState={{ disabled: back === 0 }}
          disabled={back === 0}
          onPress={() => shift(-1)}
          style={[styles.arrow, { backgroundColor: theme.raised }]}
        >
          <Icon name="right" color={back > 0 ? theme.ink : theme.bolt} />
        </Press>
      </View>

      {grades.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.grades}
        >
          {grades.map(({ climb, count }) => {
            const { label, colorId, difficulty } = climb.grade;
            const selected = grade === label;
            return (
              <Press
                key={label}
                accessibilityLabel={`${label}, ${plural(count, 'climb')}. ${selected ? 'Show all grades' : 'Highlight'}`}
                accessibilityState={{ selected }}
                onPress={() => {
                  tick();
                  setGrade(selected ? null : label);
                }}
                style={[styles.grade, selected && { backgroundColor: theme.raised }]}
              >
                <Hold
                  color={gym?.rock ?? colorId ?? 'grey'}
                  shape={climb.shape}
                  difficulty={difficulty}
                  size={40}
                  bolt={false}
                />
                <Text style={[styles.gradeText, { color: theme.ink }]}>
                  {count} {label}
                </Text>
              </Press>
            );
          })}
        </ScrollView>
      )}

      <View>
        <ClimbWall
          climbs={shown}
          width={width}
          highlight={grade}
          outdoors={gym?.rock !== undefined}
        />
        {shown.length === 0 && (
          <View style={styles.empty}>
            <Text style={[styles.title, { color: theme.ink, textAlign: 'center' }]}>
              {gym?.rock ? 'Untouched rock.' : 'Nothing but bolt holes.'}
            </Text>
            <Text style={[styles.text, { color: theme.ink, textAlign: 'center' }]}>
              {mine && back === 0
                ? 'Log a climb to put the first one up.'
                : `Skin needs time off too. Try another ${period}.`}
            </Text>
          </View>
        )}
      </View>
      {mine && <StartOver />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  back: { width: 44, height: 44, marginLeft: 10, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  name: { fontFamily: fonts.display, fontSize: 38, lineHeight: 44 },
  text: { fontFamily: fonts.body, fontSize: 16 },
  bold: { fontFamily: fonts.bold, fontSize: 15 },
  following: { minHeight: 32, justifyContent: 'center' },
  link: { fontFamily: fonts.bold, fontSize: 15, textDecorationLine: 'underline' },
  recap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 54,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 18,
    borderRadius: 18,
    backgroundColor: holdColors.yellow.face,
  },
  recapText: { fontFamily: fonts.display, fontSize: 20, color: holdColors.yellow.on, flexShrink: 1 },
  periods: {
    flexDirection: 'row',
    borderRadius: 18,
    padding: 4,
    marginHorizontal: 16,
    marginTop: 14,
  },
  period: { minHeight: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  places: { paddingHorizontal: 16, paddingTop: 12, gap: 8 },
  place: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 2,
    justifyContent: 'center',
  },
  wallHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    paddingTop: 12,
    paddingHorizontal: 16,
    borderTopWidth: 3,
  },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34 },
  arrow: { width: 48, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  grades: { paddingHorizontal: 12, paddingTop: 8 },
  grade: {
    alignItems: 'center',
    minWidth: 62,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 14,
  },
  gradeText: { fontFamily: fonts.bold, fontSize: 13 },
  empty: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
});
