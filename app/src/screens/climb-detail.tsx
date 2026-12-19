import { StyleSheet, Text, View } from 'react-native';

import { Hold } from '@/components/hold';
import { seedFrom } from '@/components/hold-shape';
import { SamplePhoto } from '@/components/sample-photo';
import { useStore } from '@/data/store';
import { fonts, holdColors, roomTint, useTheme } from '@/theme';

export function ClimbDetail({ id }: { id: string }) {
  const theme = useTheme();
  const { climbs, gyms } = useStore();
  const climb = climbs.find((other) => other.id === id);
  if (!climb) return null;

  const gym = gyms.find((other) => other.id === climb.gymId);
  const date = new Date(climb.date).toLocaleDateString('en-AU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const tries = `${climb.attempts} ${climb.attempts === 1 ? 'try' : 'tries'}`;
  const story = {
    flash: 'Flashed it, first try.',
    sent: `Sent in ${tries}.`,
    project: `Still projecting, ${tries} so far.`,
  }[climb.result];

  return (
    <View style={[styles.sheet, { backgroundColor: roomTint(theme, climb.holdColor) }]}>
      <Hold
        color={climb.holdColor}
        difficulty={climb.grade.difficulty}
        size={190}
        seed={seedFrom(climb.id)}
        attempts={climb.attempts}
        glossy={climb.result === 'flash'}
      />
      <Text style={[styles.grade, { color: theme.ink }]}>{climb.grade.label}</Text>
      <Text style={[styles.text, { color: theme.ink }]}>{story}</Text>
      <Text style={[styles.text, { color: theme.ink }]}>
        {holdColors[climb.holdColor].name} holds at {gym?.name}, {date}
      </Text>
      {(climb.caption || climb.hasPhoto) && (
        <View style={styles.extras}>
          {climb.hasPhoto && <SamplePhoto color={climb.holdColor} width={96} height={120} />}
          {climb.caption && (
            <Text style={[styles.caption, { color: theme.ink }]}>{climb.caption}</Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, alignItems: 'center', paddingHorizontal: 24, paddingTop: 20, gap: 4 },
  grade: { fontFamily: fonts.display, fontSize: 48, lineHeight: 56 },
  text: { fontFamily: fonts.body, fontSize: 16, textAlign: 'center' },
  extras: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 16 },
  caption: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, flexShrink: 1 },
});
