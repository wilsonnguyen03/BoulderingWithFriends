import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import Animated, { useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DetailsFields } from '@/components/details-fields';
import { tick } from '@/components/haptics';
import { Hold } from '@/components/hold';
import { scaleShapes, seedFrom } from '@/components/hold-shape';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { SamplePhoto } from '@/components/sample-photo';
import { CAMPUS, NOT_YET, Stickers } from '@/components/stickers';
import { SqueezeHold } from '@/components/squeeze-hold';
import { countDetails, MESSAGE_LIMIT, type Details } from '@/data/details';
import { difficultyAt } from '@/data/grades';
import { useStore } from '@/data/store';
import type { Result } from '@/data/types';
import {
  fonts,
  holdColorIds,
  holdColors,
  isRock,
  roomTint,
  useTheme,
  type HoldColorId,
} from '@/theme';

const results: { id: Result; label: string }[] = [
  { id: 'flash', label: 'Flashed' },
  { id: 'sent', label: 'Sent' },
  { id: 'project', label: NOT_YET },
];

export function LogClimb() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { climbs, currentGym: gym, addClimb, sharing, setSharing } = useStore();

  // Start from the last climb here: most people log several similar climbs in a row.
  const last = climbs.find((climb) => climb.gymId === gym.id);
  const [pickedByGym, setPicked] = useState<Record<string, number>>({});
  const lastIndex = gym.steps.findIndex((step) => step.id === last?.grade.id);
  const index = Math.min(gym.steps.length - 1, pickedByGym[gym.id] ?? Math.max(0, lastIndex));
  const step = gym.steps[index];

  // A coloured grade is the only colour worth asking for. Otherwise (V grades, numbers) ask for
  // the hold colour, starting from the last one used here.
  const [pickedColors, setPickedColors] = useState<Record<string, HoldColorId | undefined>>({});
  const picked = pickedColors[gym.id];
  const asksHoldColor = !gym.rock && !step.colorId;
  // Some gyms tag grades with one colour and set on another. That goes under Details.
  const canDiffer = !gym.rock && !!step.colorId && !gym.holdsMatchGrade;
  const lastColor = last && !isRock(last.holdColor) ? last.holdColor : 'blue';
  const color =
    gym.rock ??
    (asksHoldColor ? (picked ?? lastColor) : (canDiffer && picked) || step.colorId || lastColor);

  // A fresh set of shapes for every log, so two blues never look quite the same.
  const [shuffle] = useState(climbs.length * 3);
  const shapes = scaleShapes(gym.steps.length, seedFrom(gym.id) + shuffle);

  const [result, setResult] = useState<Result>('sent');
  const [attempts, setAttempts] = useState(2);
  const [campus, setCampus] = useState(false);
  const [details, setDetails] = useState<Details>({ styles: [] });
  const [showDetails, setShowDetails] = useState(false);
  const [caption, setCaption] = useState('');
  const [hasPhoto, setHasPhoto] = useState(false);
  const [squeezing, setSqueezing] = useState(false);
  const [posting, setPosting] = useState(false);

  const target = difficultyAt(index, gym.steps.length);
  const difficulty = useSharedValue(target);

  // Only when the scale itself changes (new gym, edited grades). Taps and squeezes drive the
  // value directly, so `index` is deliberately not a dependency.
  useEffect(() => {
    difficulty.set(difficultyAt(index, gym.steps.length));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gym.id, gym.steps.length]);

  // Keep the chosen grade in view when the scale is longer than the screen.
  const gradeRow = useRef<ScrollViewInstance>(null);
  const chipCenters = useRef<Record<string, number>>({});
  const showChosen = (animated: boolean) => {
    const center = chipCenters.current[step.id];
    if (center !== undefined) {
      gradeRow.current?.scrollTo({ x: Math.max(0, center - width / 2), animated });
    }
  };
  useEffect(() => {
    showChosen(!reduced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step.id]);

  const setIndex = (next: number) => {
    tick();
    setPicked((all) => ({ ...all, [gym.id]: next }));
  };
  const tapGrade = (next: number) => {
    if (next === index) return;
    const to = difficultyAt(next, gym.steps.length);
    difficulty.set(reduced ? to : withSpring(to, { duration: 350, dampingRatio: 0.7 }));
    setIndex(next);
  };

  // A send in one go is a flash, so result and attempts keep each other honest.
  const chooseResult = (next: Result) => {
    tick();
    setResult(next);
    if (next === 'flash') setAttempts(1);
    if (next === 'sent') setAttempts((n) => Math.max(2, n));
  };
  const changeAttempts = (by: number) => {
    const next = Math.min(99, Math.max(1, attempts + by));
    if (next === attempts) return;
    tick();
    setAttempts(next);
    if (result !== 'project') setResult(next === 1 ? 'flash' : 'sent');
  };

  const post = () => {
    if (posting) return; // A double tap must not log the climb twice.
    setPosting(true);
    const id = addClimb({
      gymId: gym.id,
      grade: { ...step, difficulty: target },
      holdColor: color,
      shape: shapes[index],
      shared: sharing,
      attempts,
      result,
      campus,
      ...details,
      caption: caption.trim() || undefined,
      hasPhoto,
    });
    router.replace({ pathname: '/posted/[id]', params: { id } });
  };

  // The details open below the fold, so bring them up once they have been laid out.
  const body = useRef<ScrollViewInstance>(null);
  const revealDetails = useRef(false);
  const detailCount = countDetails(details) + (canDiffer && picked ? 1 : 0);

  const colorRow = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={styles.row}
      contentContainerStyle={styles.rowContent}
    >
      {holdColorIds.map((id) => (
        <Press
          key={id}
          accessibilityLabel={`${holdColors[id].name} holds`}
          accessibilityState={{ selected: id === color }}
          onPress={() => {
            tick();
            // On a tagged gym, tapping the chosen colour goes back to matching the grade.
            const same = id === picked || id === step.colorId;
            const next = !asksHoldColor && same ? undefined : id;
            setPickedColors((all) => ({ ...all, [gym.id]: next }));
          }}
          style={[
            styles.color,
            { backgroundColor: id === color ? holdColors[id].face : theme.raised },
          ]}
        >
          {id !== color && (
            <View
              style={[
                styles.dot,
                { backgroundColor: holdColors[id].face, borderColor: theme.soft },
              ]}
            />
          )}
          <Text style={[styles.small, { color: id === color ? holdColors[id].on : theme.ink }]}>
            {holdColors[id].name}
          </Text>
        </Press>
      ))}
    </ScrollView>
  );

  // Whatever is left after the controls, so the caption stays on screen on small phones.
  const holdSize = Math.max(
    170,
    Math.min(
      width * 0.8,
      height - insets.top - insets.bottom - 490 - (asksHoldColor ? 24 : 0),
      340,
    ),
  );

  return (
    <Animated.View
      style={[
        styles.screen,
        {
          backgroundColor: roomTint(theme, color),
          paddingTop: insets.top + 6,
          transitionProperty: 'backgroundColor',
          transitionDuration: 200,
        },
      ]}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.top}>
          <Press
            accessibilityLabel="Close without posting"
            onPress={() => router.back()}
            style={styles.close}
          >
            <Icon name="close" color={theme.ink} />
          </Press>
          <Press
            accessibilityLabel={`Gym: ${gym.name}. Change gym or grades`}
            onPress={() => router.push('/gyms')}
            style={[styles.gym, { backgroundColor: theme.raised }]}
          >
            <Text numberOfLines={1} style={[styles.gymText, { color: theme.ink }]}>
              {gym.name}
            </Text>
            <Icon name="down" color={theme.ink} size={18} />
          </Press>
          <Press
            accessibilityRole="switch"
            accessibilityLabel="Share with friends"
            accessibilityState={{ checked: sharing }}
            onPress={() => {
              tick();
              setSharing(!sharing);
            }}
            style={[styles.share, { backgroundColor: sharing ? theme.ink : theme.raised }]}
          >
            <Icon
              name={sharing ? 'friends' : 'person'}
              color={sharing ? theme.panel : theme.ink}
              size={20}
            />
            <Text style={[styles.small, { color: sharing ? theme.panel : theme.ink }]}>
              {sharing ? 'Friends' : 'Just me'}
            </Text>
          </Press>
        </View>

        <ScrollView
          ref={body}
          onContentSizeChange={() => {
            if (!revealDetails.current) return;
            revealDetails.current = false;
            body.current?.scrollToEnd({ animated: !reduced });
          }}
          scrollEnabled={!squeezing}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.body}
        >
          <View
            style={[styles.stage, { minHeight: holdSize * 0.95 }]}
            onTouchStart={() => setSqueezing(true)}
            onTouchEnd={() => setSqueezing(false)}
            onTouchCancel={() => setSqueezing(false)}
          >
            <SqueezeHold
              color={color}
              label={step.label}
              index={index}
              shapes={shapes}
              size={holdSize}
              difficulty={difficulty}
              onStep={setIndex}
            />
            <View
              pointerEvents="none"
              style={[styles.stickers, { width: holdSize, height: holdSize }]}
            >
              <Stickers
                climb={{
                  result,
                  campus,
                  shape: shapes[index],
                  holdColor: color,
                  grade: { difficulty: index / (shapes.length - 1) },
                }}
                size={holdSize}
              />
            </View>
            <Text style={[styles.hint, { color: theme.ink }]}>
              Squeeze it, drag it up, or tap a grade
            </Text>
          </View>

          <ScrollView
            ref={gradeRow}
            onContentSizeChange={() => showChosen(false)}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.row}
            contentContainerStyle={styles.rowContent}
          >
            {gym.steps.map((option, i) => {
              const selected = i === index;
              return (
                <Press
                  key={option.id}
                  onLayout={(e) => {
                    const { x, width: chip } = e.nativeEvent.layout;
                    chipCenters.current[option.id] = x + chip / 2;
                  }}
                  accessibilityLabel={`Grade ${option.label}`}
                  accessibilityState={{ selected }}
                  onPress={() => tapGrade(i)}
                  style={[styles.grade, selected && { backgroundColor: theme.raised }]}
                >
                  <Hold
                    color={gym.rock ?? option.colorId ?? color}
                    difficulty={difficultyAt(i, gym.steps.length)}
                    size={40}
                    shape={shapes[i]}
                    bolt={false}
                  />
                  <Text maxFontSizeMultiplier={1.4} style={[styles.small, { color: theme.ink }]}>
                    {option.label}
                  </Text>
                </Press>
              );
            })}
          </ScrollView>

          {asksHoldColor && (
            <View style={styles.holdColor}>
              <Text style={[styles.small, styles.holdColorLabel, { color: theme.ink }]}>
                Hold colour
              </Text>
              {colorRow}
            </View>
          )}

          <View style={styles.padded}>
            <View style={[styles.results, { backgroundColor: theme.raised }]}>
              {results.map(({ id, label }) => (
                <Press
                  key={id}
                  accessibilityState={{ selected: result === id }}
                  onPress={() => chooseResult(id)}
                  outerStyle={{ flex: 1 }}
                  style={[styles.result, result === id && { backgroundColor: theme.ink }]}
                >
                  <Text
                    maxFontSizeMultiplier={1.3}
                    style={[styles.resultText, { color: result === id ? theme.panel : theme.ink }]}
                  >
                    {label}
                  </Text>
                </Press>
              ))}
            </View>

            <View style={styles.tries}>
              <Text style={[styles.triesText, { color: theme.ink }]}>
                {attempts} {attempts === 1 ? 'try' : 'tries'}
              </Text>
              <Press
                accessibilityRole="switch"
                accessibilityLabel="Campus, no feet"
                accessibilityState={{ checked: campus }}
                onPress={() => {
                  tick();
                  setCampus(!campus);
                }}
                style={[styles.campus, { backgroundColor: campus ? theme.ink : theme.raised }]}
              >
                <Text style={[styles.resultText, { color: campus ? theme.panel : theme.ink }]}>
                  {CAMPUS}
                </Text>
              </Press>
              <Press
                accessibilityLabel="One fewer try"
                onPress={() => changeAttempts(-1)}
                style={[styles.stepper, { backgroundColor: theme.raised }]}
              >
                <Icon name="minus" color={theme.ink} />
              </Press>
              <Press
                accessibilityLabel="One more try"
                onPress={() => changeAttempts(1)}
                style={[styles.stepper, { backgroundColor: theme.raised }]}
              >
                <Icon name="plus" color={theme.ink} />
              </Press>
            </View>

            <View style={styles.extras}>
              <Press
                accessibilityLabel={hasPhoto ? 'Remove photo' : 'Add a photo, optional'}
                onPress={() => setHasPhoto((on) => !on)}
              >
                {hasPhoto ? (
                  <SamplePhoto color={color} width={52} height={52} />
                ) : (
                  <View style={[styles.photo, { backgroundColor: theme.raised }]}>
                    <Icon name="photo" color={theme.ink} size={28} />
                  </View>
                )}
              </Press>
              <TextInput
                value={caption}
                onChangeText={setCaption}
                placeholder="Optional description"
                placeholderTextColor={theme.soft}
                accessibilityLabel="Description, optional"
                maxLength={MESSAGE_LIMIT}
                multiline
                rows={1}
                submitBehavior="blurAndSubmit"
                returnKeyType="done"
                style={[styles.caption, { backgroundColor: theme.raised, color: theme.ink }]}
              />
              <Press
                accessibilityLabel={
                  detailCount ? `Details, ${detailCount} added` : 'Details, optional'
                }
                accessibilityState={{ expanded: showDetails }}
                onPress={() => {
                  tick();
                  revealDetails.current = !showDetails;
                  setShowDetails(!showDetails);
                }}
                style={[
                  styles.details,
                  { backgroundColor: detailCount ? theme.ink : theme.raised },
                ]}
              >
                <Text style={[styles.resultText, { color: detailCount ? theme.panel : theme.ink }]}>
                  Details
                </Text>
                <Icon
                  name={showDetails ? 'up' : 'down'}
                  color={detailCount ? theme.panel : theme.ink}
                  size={16}
                />
              </Press>
            </View>
            {showDetails && (
              <>
                <DetailsFields value={details} gradeLabel={step.label} onChange={setDetails} />
                {canDiffer && (
                  <View style={{ gap: 8 }}>
                    <Text style={[styles.question, { color: theme.ink }]}>
                      Holds a different colour to the tag?
                    </Text>
                    <View style={{ marginHorizontal: -16 }}>{colorRow}</View>
                  </View>
                )}
              </>
            )}
          </View>
        </ScrollView>

        <View
          style={[styles.padded, { paddingTop: 8, paddingBottom: Math.max(insets.bottom, 12) }]}
        >
          <Press onPress={post} style={[styles.post, { backgroundColor: theme.ink }]}>
            <Text style={[styles.postText, { color: theme.panel }]}>
              {gym.rock ? 'Chalk it up' : 'Bolt it on'}
            </Text>
          </Press>
        </View>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingHorizontal: 12,
  },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  gym: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    flexShrink: 1,
  },
  share: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
  },
  gymText: { fontFamily: fonts.bold, fontSize: 16, flexShrink: 1 },
  body: { flexGrow: 1, gap: 12 },
  stage: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  hint: { fontFamily: fonts.body, fontSize: 14 },
  row: { flexGrow: 0, flexShrink: 0 },
  rowContent: { paddingHorizontal: 14, gap: 4, flexGrow: 1, justifyContent: 'center' },
  grade: {
    minWidth: 48,
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 6,
    borderRadius: 14,
  },
  small: { fontFamily: fonts.bold, fontSize: 13 },
  holdColor: { gap: 6 },
  holdColorLabel: { textAlign: 'center' },
  question: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26 },
  color: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 44,
    paddingHorizontal: 13,
    borderRadius: 14,
  },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1 },
  padded: { paddingHorizontal: 16, gap: 12 },
  results: { flexDirection: 'row', borderRadius: 18, padding: 4 },
  result: { minHeight: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  resultText: { fontFamily: fonts.bold, fontSize: 16 },
  tries: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  campus: {
    minHeight: 46,
    paddingHorizontal: 13,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickers: { position: 'absolute', top: 0 },
  triesText: { fontFamily: fonts.display, fontSize: 26, flex: 1 },
  stepper: {
    width: 50,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  extras: { flexDirection: 'row', gap: 10 },
  photo: {
    width: 52,
    height: 52,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  details: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 52,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  caption: {
    flex: 1,
    minHeight: 52,
    maxHeight: 110,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  post: { minHeight: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  postText: { fontFamily: fonts.display, fontSize: 24 },
});
