import { StyleSheet, Text, View } from 'react-native';

import type { Climb } from '@/data/types';
import { fonts, isRock } from '@/theme';
import { extentOf, outlineOf } from './hold-shape';

/** The words for a climb that has not gone yet, and for climbing without feet. */
export const NOT_YET = 'Not yet';
export const CAMPUS = 'Campus';

type Props = {
  climb: Pick<Climb, 'result' | 'campus' | 'shape' | 'holdColor'> & {
    grade: { difficulty: number };
  };
  /** Size of the hold they are stuck to. */
  size: number;
};

/** Stuck on the top right edge of a hold, stacking upwards so the hold stays visible. Paper for "Not yet", tape for "Campus". */
export function Stickers({ climb, size }: Props) {
  const fontSize = Math.min(22, Math.max(11, size * 0.095));
  const { up } = extentOf(outlineOf(climb.shape, climb.grade.difficulty, isRock(climb.holdColor)));
  // Holds fill 88% of their box. The lowest sticker overlaps the top edge by about its own height.
  const bottom = size * (0.5 + up * 0.44) - fontSize * 1.5;
  const sticker = (label: string, paper: boolean, tilt: number) => (
    <View
      style={[
        styles.sticker,
        {
          backgroundColor: paper ? '#FFFFFF' : '#1D2B36',
          borderColor: paper ? '#1D2B36' : '#FFFFFF',
          borderRadius: paper ? fontSize : 3,
          paddingHorizontal: fontSize * 0.6,
          transform: [{ rotate: `${tilt}deg` }],
        },
      ]}
    >
      <Text
        numberOfLines={1}
        allowFontScaling={false}
        style={{
          fontFamily: fonts.display,
          fontSize,
          lineHeight: fontSize * 1.45,
          color: paper ? '#1D2B36' : '#FFFFFF',
        }}
      >
        {label}
      </Text>
    </View>
  );

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        bottom,
        left: size * 0.5,
        width: size, // Room to hang past the hold without wrapping.
        alignItems: 'flex-start',
        gap: fontSize * 0.3,
      }}
    >
      {climb.result === 'project' && sticker(NOT_YET, true, 9)}
      {climb.campus && sticker(CAMPUS, false, -7)}
    </View>
  );
}

const styles = StyleSheet.create({
  sticker: { borderWidth: 1.5 },
});
