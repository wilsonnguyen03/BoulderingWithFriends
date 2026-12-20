import { router } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccountForm } from '@/components/account-form';
import { Avatar } from '@/components/avatar';
import { ColorRow } from '@/components/color-row';
import { BigButton, Field, TextLink } from '@/components/form';
import { GymList } from '@/components/gym-list';
import { tick } from '@/components/haptics';
import { Hold } from '@/components/hold';
import type { HoldShape } from '@/components/hold-shape';
import { Icon } from '@/components/icon';
import { easeOut } from '@/components/motion';
import { PersonRow } from '@/components/person-row';
import { Press } from '@/components/press';
import { useEnterApp } from '@/components/use-enter-app';
import { handleProblem, NAME_MAXIMUM, nameProblem, toHandle } from '@/data/names';
import { ME } from '@/data/sample';
import { useStore } from '@/data/store';
import { fonts, roomTint, useTheme, type HoldColorId } from '@/theme';
import { CLEAR, moves, type Move } from './moves';
import { useClimb, Wall, type Station } from './wall';

type Step = 'name' | 'look' | 'gym' | 'thing' | 'account' | 'handle' | 'friends';

/** The hold each question hangs on, and the move that leaves it. */
const route: Record<Step, { color: HoldColorId; family: HoldShape['family']; leave: Move }> = {
  name: { color: 'yellow', family: 'jug', leave: 'reach' },
  look: { color: 'orange', family: 'jug', leave: 'dyno' },
  gym: { color: 'blue', family: 'ear', leave: 'traverse' },
  thing: { color: 'green', family: 'pocket', leave: 'rockover' },
  account: { color: 'purple', family: 'sloper', leave: 'swing' },
  handle: { color: 'red', family: 'horn', leave: 'dyno' },
  friends: { color: 'pink', family: 'wedge', leave: 'mantle' },
};
const everything: Step[] = ['name', 'look', 'gym', 'thing', 'account', 'handle', 'friends'];
/** For a guest who already has a wall and is only now making an account. */
const justAccount: Step[] = ['account', 'handle', 'friends'];

/** Roomy enough for an initial to stay readable. */
const avatarShapes: HoldShape['family'][] = ['jug', 'ear', 'pocket', 'horn', 'wedge'];
const things = [
  'Slab apologist.',
  'Dyno chaser.',
  'Crimp goblin.',
  'Overhang addict.',
  'Campus show-off.',
  'Professional faller.',
  'Here for the snacks.',
];

/** Signing up as a short climb: one question per hold, one move between questions. */
export function GetStarted() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { setUp, finishSetup, signUp, continueAsGuest, me, updateMe, people } = useStore();
  const leave = useEnterApp();
  const [returning] = useState(setUp);
  const steps = returning ? justAccount : everything;
  const top = steps.length;

  const { stations, topY } = useMemo(() => {
    const all: Station[] = [{ x: 0, y: 0 }];
    for (const id of steps) {
      const { dx, dy } = moves[route[id].leave];
      const from = all[all.length - 1];
      all.push({ x: from.x + dx * width, y: from.y + dy * height });
    }
    return { stations: all, topY: all[all.length - 1].y + 48 };
  }, [steps, width, height]);

  const climb = useClimb(stations);
  const { at, moving, go, skip, start, t, leg } = climb;
  const step: Step | undefined = steps[at];
  const [tried, setTried] = useState(false);
  const [typedHandle, setTypedHandle] = useState<string>();

  const handle = typedHandle ?? toHandle(me.name);
  const others = people.filter((person) => person.id !== ME);
  const nameError = nameProblem(me.name);
  const handleError = handleProblem(
    handle,
    others.map((person) => person.handle),
  );

  const next = () => {
    if (!step) return;
    setTried(false);
    go(at + 1, route[step].leave);
  };
  const saveName = () => {
    setTried(true);
    if (nameError) return;
    updateMe({ name: me.name.trim() });
    next();
  };
  const saveHandle = () => {
    setTried(true);
    if (handleError) return;
    updateMe({ handle });
    next();
  };
  // Once there is an account, there is no going back to making one.
  const canGoBack = at > 0 && !!step && steps[at - 1] !== 'account';
  const back = () => {
    setTried(false);
    go(at - 1, 'downclimb');
  };

  useEffect(() => {
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Android's back button climbs down a question instead of leaving.
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (at === 0 && !moving) return false;
      if (canGoBack && !moving) back();
      return true;
    });
    return () => listener.remove();
  });

  const done = !step && !moving;
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => {
      finishSetup();
      leave(returning ? 'back' : 'first climb');
    }, 1000); // Long enough to enjoy the top.
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const gripSize = Math.min(width * 0.36, height * 0.2, 170);
  const gripY = insets.top + 50 + gripSize / 2;

  // The question drops away as we let go, and comes back once the next hold is caught.
  const card = useAnimatedStyle(() => {
    const now = t.get();
    const caught = moves[leg.get().move].seconds;
    const shown = now < CLEAR ? 1 - easeOut(now / CLEAR) : easeOut((now - caught - 0.08) / 0.32);
    return { opacity: shown, transform: [{ translateY: (1 - shown) * 80 }] };
  });
  const shout = useAnimatedStyle(() => {
    const now = t.get();
    const caught = moves[leg.get().move].seconds;
    const shown = easeOut((now - CLEAR) / 0.18) * (1 - easeOut((now - caught + 0.08) / 0.12));
    return { opacity: shown, transform: [{ scale: 0.7 + 0.3 * shown }, { rotate: '-5deg' }] };
  });

  // Long lists scroll, so their button stays put underneath as a footer.
  const question: Record<
    Step,
    { title: string; line?: string; body: ReactNode; footer?: ReactNode }
  > = {
    name: {
      title: 'What do we call you?',
      body: (
        <>
          <Field
            label="Name"
            value={me.name}
            onChangeText={(name) => updateMe({ name })}
            error={tried ? nameError : undefined}
            autoComplete="off"
            returnKeyType="next"
            onSubmitEditing={saveName}
            maxLength={NAME_MAXIMUM}
          />
          <BigButton label="Next" onPress={saveName} />
        </>
      ),
    },
    look: {
      title: 'Which hold is you?',
      line: 'It goes next to your name.',
      body: (
        <>
          <View style={{ marginHorizontal: -20 }}>
            <ColorRow
              noun="for your hold"
              value={me.color}
              onChange={(color) => updateMe({ color })}
            />
          </View>
          <BigButton
            quiet
            label="Try another shape"
            onPress={() => {
              tick();
              const now = avatarShapes.indexOf(me.family);
              updateMe({ family: avatarShapes[(now + 1) % avatarShapes.length] });
            }}
          />
          <BigButton label="That’s me" onPress={next} />
        </>
      ),
    },
    gym: {
      title: 'Where do you climb?',
      line: 'If the colours go in a different order, tap “Edit grades”.',
      body: <GymList />,
      footer: <BigButton label="That’s my spot" onPress={next} />,
    },
    thing: {
      title: 'What’s your thing?',
      line: 'It goes on your profile.',
      body: (
        <>
          <View style={styles.things}>
            {things.map((bio) => {
              const selected = me.bio === bio;
              return (
                <Press
                  key={bio}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    updateMe({ bio });
                    next();
                  }}
                  style={[
                    styles.thing,
                    {
                      backgroundColor: theme.raised,
                      borderColor: selected ? theme.ink : theme.raised,
                    },
                  ]}
                >
                  <Text style={[styles.bold, { color: theme.ink }]}>{bio.slice(0, -1)}</Text>
                </Press>
              );
            })}
          </View>
          <TextLink
            label="None of these"
            onPress={() => {
              updateMe({ bio: '' });
              next();
            }}
          />
        </>
      ),
    },
    account: {
      title: returning ? 'Save your wall' : 'Keep your climbs?',
      body: (
        <>
          <AccountForm
            isNew
            onDone={() => {
              if (moving) return;
              signUp();
              next();
            }}
          />
          <View style={styles.links}>
            {!returning && (
              <TextLink
                label="Not now"
                onPress={() => {
                  continueAsGuest();
                  go(top, 'dyno');
                }}
              />
            )}
            <TextLink label="I have an account" onPress={() => router.replace('/log-in')} />
          </View>
        </>
      ),
    },
    handle: {
      title: 'Pick a username',
      body: (
        <>
          <Field
            label="Username"
            value={handle}
            onChangeText={(text) => setTypedHandle(toHandle(text))}
            error={tried || typedHandle !== undefined ? handleError : undefined}
            hint="Friends find you with this."
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            returnKeyType="next"
            onSubmitEditing={saveHandle}
            maxLength={NAME_MAXIMUM}
          />
          <BigButton label="Next" onPress={saveHandle} />
        </>
      ),
    },
    friends: {
      title: 'Know any of these?',
      line: 'Follow people to see the climbs they share.',
      body: (
        <View style={{ marginHorizontal: -16 }}>
          {others.map((person) => (
            <PersonRow key={person.id} person={person} />
          ))}
        </View>
      ),
      footer: <BigButton label="Top out" onPress={next} />,
    },
  };
  const asked = step && question[step];

  const grips = [
    ...steps.map((id) =>
      id === 'look' ? (
        <Avatar key={id} person={me} size={gripSize} />
      ) : (
        <Hold
          key={id}
          color={route[id].color}
          shape={{ family: route[id].family, seed: 12 }}
          difficulty={0.15}
          size={gripSize}
          attempts={3}
        />
      ),
    ),
    <Avatar key="top" person={me} size={gripSize} />, // Sitting on top of the wall at the end.
  ];
  const upcoming = step
    ? [
        at + 1,
        ...(step === 'account' && !returning ? [top] : []),
        ...(canGoBack ? [at - 1] : []),
      ]
    : [];

  return (
    <View style={{ flex: 1, backgroundColor: roomTint(theme, me.color) }}>
      <Wall
        climb={climb}
        stations={stations}
        next={upcoming}
        width={width}
        height={height}
        gripY={gripY}
        topY={topY}
        grips={grips}
        gripSize={gripSize}
      />
      {moving && (
        <Pressable
          accessibilityLabel="Skip the move"
          onPress={skip}
          style={[StyleSheet.absoluteFill, styles.center]}
        >
          {/* On a strip of tape, so it stays readable over the holds going past. */}
          <Animated.View style={[styles.tape, { backgroundColor: theme.ink }, shout]}>
            <Text style={[styles.shout, { color: theme.panel }]}>{moves[climb.move].name}</Text>
          </Animated.View>
        </Pressable>
      )}

      {step && !moving && (at === 0 || canGoBack) && (
        <Press
          accessibilityLabel={at > 0 ? 'Previous question' : 'Back'}
          onPress={() => {
            if (at > 0) back();
            else if (router.canGoBack()) router.back();
            else router.replace('/welcome');
          }}
          outerStyle={{ position: 'absolute', left: 10, top: insets.top + 6 }}
          style={[styles.back, { backgroundColor: theme.panel }]}
        >
          <Icon name="left" color={theme.ink} />
        </Press>
      )}
      {step && (
        <View style={[styles.count, { top: insets.top + 10, backgroundColor: theme.panel }]}>
          <Text
            accessibilityLabel={`Question ${at + 1} of ${top}`}
            style={[styles.bold, { color: theme.ink }]}
          >
            {at + 1} of {top}
          </Text>
        </View>
      )}

      <KeyboardAvoidingView
        behavior="padding"
        pointerEvents={moving ? 'none' : 'box-none'}
        style={[styles.lower, { paddingTop: gripY + gripSize / 2 + 8 }]}
      >
        {asked ? (
          <Animated.View
            style={[
              styles.card,
              { backgroundColor: theme.panel, paddingBottom: Math.max(insets.bottom, 14) },
              card,
            ]}
          >
            <ScrollView
              key={step}
              keyboardShouldPersistTaps="handled"
              style={{ flexGrow: 0, flexShrink: 1 }}
              contentContainerStyle={styles.question}
            >
              <View accessibilityLiveRegion="polite" style={{ gap: 4 }}>
                <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
                  {asked.title}
                </Text>
                {asked.line && (
                  <Text style={[styles.text, { color: theme.ink }]}>{asked.line}</Text>
                )}
              </View>
              {asked.body}
            </ScrollView>
            {asked.footer && <View style={styles.footer}>{asked.footer}</View>}
          </Animated.View>
        ) : (
          <Animated.View
            accessibilityLiveRegion="polite"
            style={[styles.center, { flex: 1, paddingHorizontal: 20 }, card]}
          >
            <View style={[styles.topped, { backgroundColor: theme.panel }]}>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[styles.shout, { color: theme.ink, fontSize: 46 }]}
              >
                Topped out!
              </Text>
              <Text style={[styles.bold, styles.cheer, { color: theme.ink }]}>
                Nice one, {me.name}.{returning ? '' : ' Let’s log a climb.'}
              </Text>
            </View>
          </Animated.View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  shout: { fontFamily: fonts.display, fontSize: 54, textAlign: 'center' },
  tape: { paddingHorizontal: 22, paddingVertical: 4, borderRadius: 6 },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    position: 'absolute',
    right: 12,
    minHeight: 36,
    borderRadius: 18,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  lower: { flex: 1, justifyContent: 'flex-end' },
  card: {
    flexShrink: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  question: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 4, gap: 14 },
  footer: { paddingHorizontal: 20, paddingTop: 10 },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36 },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
  bold: { fontFamily: fonts.bold, fontSize: 16 },
  topped: { borderRadius: 24, paddingHorizontal: 22, paddingVertical: 16, gap: 4 },
  cheer: { fontSize: 18, textAlign: 'center' },
  things: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thing: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 2,
    justifyContent: 'center',
  },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
});
