import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BigButton } from '@/components/form';
import { tick } from '@/components/haptics';
import { scaleShapes } from '@/components/hold-shape';
import { SqueezeHold } from '@/components/squeeze-hold';
import { WallSurface } from '@/components/wall-surface';
import { fonts, roomTint, useTheme, type HoldColorId } from '@/theme';

/** What the hold says as it gets harder. */
const moods: { word: string; color: HoldColorId }[] = [
  { word: 'Hello', color: 'yellow' },
  { word: 'Easy', color: 'green' },
  { word: 'Ooh', color: 'blue' },
  { word: 'Ooft', color: 'red' },
  { word: 'Help', color: 'purple' },
  { word: 'Nope', color: 'black' },
];
const shapes = scaleShapes(moods.length, 31);

export function Welcome() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const difficulty = useSharedValue(0);
  const { word, color } = moods[index];
  const size = Math.min(width * 0.86, height * 0.42, 380);

  return (
    <Animated.View
      style={[
        styles.screen,
        {
          backgroundColor: roomTint(theme, color),
          paddingTop: insets.top + 20,
          paddingBottom: Math.max(insets.bottom, 16),
          transitionProperty: 'backgroundColor',
          transitionDuration: 200,
        },
      ]}
    >
      <WallSurface width={width} height={height} gap={width / 6} />
      <View>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1.1}
          style={[styles.name, { color: theme.ink, fontSize: Math.min(width * 0.235, 110) }]}
        >
          BouldR
        </Text>
        <Text style={[styles.line, { color: theme.ink }]}>
          Log your climbs. Cheer on your friends.
        </Text>
      </View>
      <View style={styles.stage}>
        <SqueezeHold
          name="Hold to squeeze, just for fun"
          color={color}
          label={word}
          index={index}
          shapes={shapes}
          size={size}
          difficulty={difficulty}
          onStep={(next) => {
            tick();
            setIndex(next);
          }}
        />
        <Text style={[styles.hint, { color: theme.ink }]}>Go on, squeeze it or drag it up</Text>
      </View>
      <View style={{ gap: 10 }}>
        <BigButton label="Get started" onPress={() => router.push('/sign-up')} />
        <BigButton quiet label="I have an account" onPress={() => router.push('/log-in')} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 20, gap: 8 },
  name: { fontFamily: fonts.display, textAlign: 'center' },
  line: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, textAlign: 'center' },
  stage: { flex: 1, alignItems: 'center' },
  hint: { fontFamily: fonts.body, fontSize: 15, paddingBottom: 10 },
});
