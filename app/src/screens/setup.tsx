import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { ColorRow } from '@/components/color-row';
import { BigButton, Field, TextLink } from '@/components/form';
import { GymList } from '@/components/gym-list';
import { thud, tick } from '@/components/haptics';
import { Hold } from '@/components/hold';
import type { HoldShape } from '@/components/hold-shape';
import { Icon } from '@/components/icon';
import { PersonRow } from '@/components/person-row';
import { Press } from '@/components/press';
import { useEnterApp } from '@/components/use-enter-app';
import { ME } from '@/data/sample';
import { useStore } from '@/data/store';
import { fonts, roomTint, useTheme } from '@/theme';

type Step = 'you' | 'gym' | 'friends';

/** Roomy enough for an initial to stay readable. */
const avatarShapes: HoldShape['family'][] = ['jug', 'ear', 'pocket', 'horn', 'wedge'];
const HANDLE_MINIMUM = 3;
const toHandle = (text: string) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20);

/** The first-time questions, also shown to a guest who makes an account later. */
export function Setup() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { account, setUp, finishSetup, me, updateMe, people } = useStore();
  const leave = useEnterApp();
  const [returning] = useState(setUp); // A guest signing up already has a gym and a wall.
  const [at, setAt] = useState(0);
  const [typedHandle, setTypedHandle] = useState<string | null>(null);
  const [tried, setTried] = useState(false);

  const member = account === 'member';
  const steps: Step[] = !member ? ['you', 'gym'] : returning ? ['you', 'friends'] : ['you', 'gym', 'friends'];
  const step = steps[at];
  const last = at === steps.length - 1;

  const handle = typedHandle ?? toHandle(me.name);
  const others = people.filter((person) => person.id !== ME);
  const nameError = me.name.trim() ? undefined : 'Enter a name. A nickname is fine.';
  const handleError =
    handle.length < HANDLE_MINIMUM
      ? `Use at least ${HANDLE_MINIMUM} letters or numbers.`
      : others.some((person) => person.handle === handle)
        ? `@${handle} is taken. Try another.`
        : undefined;

  const next = () => {
    if (step === 'you') {
      setTried(true);
      if (nameError || (member && handleError)) return;
      updateMe({ name: me.name.trim(), handle: member ? handle : undefined });
    }
    if (!last) {
      tick();
      setAt(at + 1);
      return;
    }
    thud();
    finishSetup();
    leave(returning ? 'back' : 'first climb');
  };

  const title = {
    you: 'Who’s climbing?',
    gym: 'Where do you climb?',
    friends: 'Know any of these?',
  }[step];
  const line = {
    you: undefined,
    gym: 'Pick your usual spot. If its colours go in a different order, tap “Edit grades”.',
    friends: 'Follow people to see the climbs they share.',
  }[step];

  return (
    <Animated.View
      style={{
        flex: 1,
        backgroundColor: step === 'you' ? roomTint(theme, me.color) : theme.panel,
        transitionProperty: 'backgroundColor',
        transitionDuration: 200,
      }}
    >
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        {at > 0 ? (
          <Press accessibilityLabel="Back" onPress={() => setAt(at - 1)} style={styles.back}>
            <Icon name="left" color={theme.ink} />
          </Press>
        ) : (
          <View style={styles.back} />
        )}
        <View
          accessible
          accessibilityLabel={`Step ${at + 1} of ${steps.length}`}
          style={styles.progress}
        >
          {steps.map((id, i) => (
            <View key={id} style={{ opacity: i <= at ? 1 : 0.35 }}>
              <Hold
                color={i <= at ? me.color : 'grey'}
                shape={{ family: avatarShapes[i], seed: 20 + i * 9 }}
                difficulty={0}
                size={34}
                bolt={false}
                texture={false}
              />
            </View>
          ))}
        </View>
        <View style={styles.back} />
      </View>

      <ScrollView
        key={step}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        <Animated.View entering={FadeIn.duration(180)} style={{ gap: 14 }}>
          <View style={styles.padded}>
            <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
              {title}
            </Text>
            {line && <Text style={[styles.text, { color: theme.ink }]}>{line}</Text>}
          </View>

          {step === 'you' && (
            <>
              <Press
                accessibilityLabel="Change the shape of your hold"
                onPress={() => {
                  tick();
                  const now = avatarShapes.indexOf(me.family);
                  updateMe({ family: avatarShapes[(now + 1) % avatarShapes.length] });
                }}
                outerStyle={{ alignSelf: 'center' }}
                style={{ alignItems: 'center' }}
              >
                <Avatar person={me} size={150} />
                <Text style={[styles.text, { color: theme.ink }]}>
                  This is you. Tap for another shape
                </Text>
              </Press>
              <ColorRow
                noun="for your hold"
                value={me.color}
                onChange={(color) => updateMe({ color })}
              />
              <View style={styles.padded}>
                <Field
                  label="Name"
                  value={me.name}
                  onChangeText={(name) => updateMe({ name })}
                  error={tried ? nameError : undefined}
                  autoComplete="off"
                  maxLength={20}
                />
                {member && (
                  <Field
                    label="Username"
                    value={handle}
                    onChangeText={(text) => setTypedHandle(toHandle(text))}
                    error={tried || typedHandle !== null ? handleError : undefined}
                    hint="Friends find you with this."
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="off"
                    maxLength={20}
                  />
                )}
              </View>
            </>
          )}
          {step === 'gym' && (
            <View style={styles.padded}>
              <GymList />
            </View>
          )}
          {step === 'friends' && (
            <View>
              {others.map((person) => (
                <PersonRow key={person.id} person={person} />
              ))}
            </View>
          )}
        </Animated.View>
      </ScrollView>

      <View style={[styles.padded, { paddingTop: 8, paddingBottom: Math.max(insets.bottom, 12) }]}>
        <BigButton
          label={!last ? 'Next' : returning ? 'Done' : 'Log your first climb'}
          onPress={next}
        />
        {last && !returning && (
          <TextLink
            label="Look around first"
            onPress={() => {
              finishSetup();
              leave('home');
            }}
          />
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  progress: { flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 4 },
  padded: { paddingHorizontal: 20, gap: 12 },
  title: { fontFamily: fonts.display, fontSize: 36, lineHeight: 42 },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
});
