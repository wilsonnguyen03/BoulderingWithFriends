import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { DetailsFields } from '@/components/details-fields';
import { FinishClimb } from '@/components/finish-climb';
import { Hold } from '@/components/hold';
import { Press } from '@/components/press';
import { SamplePhoto } from '@/components/sample-photo';
import { Stickers } from '@/components/stickers';
import { countDetails, describeDetails, MESSAGE_LIMIT } from '@/data/details';
import { ME } from '@/data/sample';
import { useStore } from '@/data/store';
import { fonts, holdColors, roomTint, useTheme } from '@/theme';

export function ClimbDetail({ id }: { id: string }) {
  const theme = useTheme();
  const { allClimbs, gyms, people, updateClimb, finishClimb, undoFinish } = useStore();
  const [editing, setEditing] = useState(false);
  const climb = allClimbs.find((other) => other.id === id);
  if (!climb) return null;

  const person = climb.personId === ME ? undefined : people.find((p) => p.id === climb.personId);
  const gym = gyms.find((other) => other.id === climb.gymId);
  const dayOf = (time: number) =>
    new Date(time).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
  const date = dayOf(climb.date);
  const firstTried = climb.notYet && dayOf(climb.notYet.date);
  const canFinish = !person && climb.result === 'project';
  const holdSize = canFinish ? 150 : 190;
  const tries = `${climb.attempts} ${climb.attempts === 1 ? 'try' : 'tries'}`;
  const who = person ? `${person.name} ` : '';
  const story = {
    flash: person ? `${who}flashed it.` : 'Flashed it, first try.',
    sent: person ? `${who}sent it in ${tries}.` : `Sent in ${tries}.`,
    project: person ? `${who}hasn’t got it yet, ${tries} so far.` : `Not yet. ${tries} so far.`,
  }[climb.result];

  const details = describeDetails(climb);
  const hasDetails = countDetails(climb) > 0 || !!climb.caption;

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      style={{ flex: 1, backgroundColor: roomTint(theme, climb.holdColor) }}
      contentContainerStyle={styles.sheet}
    >
      <View>
        <Hold
          color={climb.holdColor}
          difficulty={climb.grade.difficulty}
          size={holdSize}
          shape={climb.shape}
          attempts={climb.attempts}
          glossy={climb.result === 'flash'}
        />
        <Stickers climb={climb} size={holdSize} />
      </View>
      <Text style={[styles.grade, { color: theme.ink }]}>{climb.grade.label}</Text>
      <Text style={[styles.text, { color: theme.ink }]}>
        {story}
        {climb.campus ? ' No feet.' : ''}
      </Text>
      <Text style={[styles.text, { color: theme.ink }]}>
        {holdColors[climb.holdColor].name} {gym?.rock ? 'rock' : 'holds'} at {gym?.name}, {date}
      </Text>
      {firstTried && firstTried !== date && (
        <Text style={[styles.text, { color: theme.ink }]}>First tried {firstTried}</Text>
      )}
      {canFinish && !editing && (
        <FinishClimb
          climb={climb}
          onStillTrying={(attempts) => updateClimb(climb.id, { attempts })}
          onSent={(attempts) => {
            finishClimb(climb.id, attempts);
            router.replace({ pathname: '/posted/[id]', params: { id: climb.id } });
          }}
        />
      )}
      {details !== '' && !editing && (
        <Text style={[styles.details, { color: theme.ink }]}>{details}</Text>
      )}
      {!editing && (climb.caption || climb.hasPhoto) && (
        <View style={styles.extras}>
          {climb.hasPhoto && <SamplePhoto color={climb.holdColor} width={96} height={120} />}
          {climb.caption && (
            <Text style={[styles.caption, { color: theme.ink }]}>{climb.caption}</Text>
          )}
        </View>
      )}
      {editing && (
        <View style={styles.form}>
          <DetailsFields
            value={{ styles: climb.styles, feel: climb.feel }}
            gradeLabel={climb.grade.label}
            onChange={(next) => updateClimb(climb.id, next)}
          />
          <Text style={[styles.question, { color: theme.ink }]}>Description</Text>
          <TextInput
            value={climb.caption ?? ''}
            onChangeText={(text) => updateClimb(climb.id, { caption: text || undefined })}
            accessibilityLabel="Description, optional"
            maxLength={MESSAGE_LIMIT}
            multiline
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
            style={[styles.message, { backgroundColor: theme.raised, color: theme.ink }]}
          />
        </View>
      )}
      {!person && climb.notYet && !editing && (
        <Press onPress={() => undoFinish(climb.id)} style={styles.undo}>
          <Text style={[styles.undoText, { color: theme.ink }]}>Change back to “Not yet”</Text>
        </Press>
      )}
      {!person && (
        <Press
          onPress={() => {
            if (editing) updateClimb(climb.id, { caption: climb.caption?.trim() || undefined });
            setEditing(!editing);
          }}
          style={[styles.edit, { backgroundColor: editing ? theme.ink : theme.raised }]}
        >
          <Text style={[styles.editText, { color: editing ? theme.panel : theme.ink }]}>
            {editing ? 'Done' : hasDetails ? 'Edit details' : 'Add details'}
          </Text>
        </Press>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sheet: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
    gap: 4,
  },
  details: { fontFamily: fonts.bold, fontSize: 16, textAlign: 'center', marginTop: 8 },
  form: { alignSelf: 'stretch', gap: 8, marginTop: 12 },
  question: { fontFamily: fonts.display, fontSize: 20, lineHeight: 26, marginTop: 4 },
  message: {
    minHeight: 84,
    borderRadius: 14,
    padding: 14,
    fontFamily: fonts.body,
    fontSize: 16,
    textAlignVertical: 'top',
  },
  edit: {
    minHeight: 48,
    marginTop: 16,
    paddingHorizontal: 22,
    borderRadius: 24,
    justifyContent: 'center',
  },
  undo: { minHeight: 44, marginTop: 8, justifyContent: 'center' },
  undoText: { fontFamily: fonts.bold, fontSize: 15, textDecorationLine: 'underline' },
  editText: { fontFamily: fonts.bold, fontSize: 16 },
  grade: { fontFamily: fonts.display, fontSize: 48, lineHeight: 56 },
  text: { fontFamily: fonts.body, fontSize: 16, textAlign: 'center' },
  extras: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 16 },
  caption: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, flexShrink: 1 },
});
