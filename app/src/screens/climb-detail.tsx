import { StyleSheet, Text, View } from 'react-native';

import { Hold } from '@/components/hold';
import { SamplePhoto } from '@/components/sample-photo';
import { Stickers } from '@/components/stickers';
import { ME } from '@/data/sample';
import { useStore } from '@/data/store';
import { fonts, holdColors, roomTint, useTheme } from '@/theme';

export function ClimbDetail({ id }: { id: string }) {
  const theme = useTheme();
  const { allClimbs, gyms, people } = useStore();
  const climb = allClimbs.find((other) => other.id === id);
  if (!climb) return null;

  const person = climb.personId === ME ? undefined : people.find((p) => p.id === climb.personId);
  const gym = gyms.find((other) => other.id === climb.gymId);
  const date = new Date(climb.date).toLocaleDateString('en-AU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const tries = `${climb.attempts} ${climb.attempts === 1 ? 'try' : 'tries'}`;
  const who = person ? `${person.name} ` : '';
  const story = {
    flash: person ? `${who}flashed it.` : 'Flashed it, first try.',
    sent: person ? `${who}sent it in ${tries}.` : `Sent in ${tries}.`,
    project: person ? `${who}hasn’t got it yet, ${tries} so far.` : `Not yet. ${tries} so far.`,
  }[climb.result];

  return (
    <View style={[styles.sheet, { backgroundColor: roomTint(theme, climb.holdColor) }]}>
      <View>
        <Hold
          color={climb.holdColor}
          difficulty={climb.grade.difficulty}
          size={190}
          shape={climb.shape}
          attempts={climb.attempts}
          glossy={climb.result === 'flash'}
        />
        <Stickers climb={climb} size={190} />
      </View>
      <Text style={[styles.grade, { color: theme.ink }]}>{climb.grade.label}</Text>
      <Text style={[styles.text, { color: theme.ink }]}>
        {story}
        {climb.campus ? ' No feet.' : ''}
      </Text>
      <Text style={[styles.text, { color: theme.ink }]}>
        {holdColors[climb.holdColor].name} {gym?.rock ? 'rock' : 'holds'} at {gym?.name}, {date}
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
