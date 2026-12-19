import { StyleSheet, Text, View } from 'react-native';

import type { GradeStep } from '@/data/types';
import { fonts, holdColors, useTheme } from '@/theme';

/** The little tag a gym tapes beside a route. Coloured only when the grade itself is a colour. */
export function GradeTag({ grade }: { grade: GradeStep }) {
  const theme = useTheme();
  const color = grade.colorId && holdColors[grade.colorId];
  return (
    <View style={[styles.tag, { backgroundColor: color?.face ?? theme.raised }]}>
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
        style={[styles.text, { color: color?.on ?? theme.ink }]}
      >
        {grade.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 3, maxWidth: 84 },
  text: { fontFamily: fonts.bold, fontSize: 12 },
});
