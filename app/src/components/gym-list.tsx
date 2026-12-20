import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useStore } from '@/data/store';
import { fonts, holdColors, useTheme } from '@/theme';
import { Press } from './press';
import { ScaleRow } from './scale-row';

/** Every place to climb, the chosen one outlined, and a way to add another. */
export function GymList({ onPick }: { onPick?: () => void }) {
  const theme = useTheme();
  const { gyms, currentGym, setCurrentGym, addGym } = useStore();
  return (
    <>
      {gyms.map((gym) => {
        const selected = gym.id === currentGym.id;
        return (
          <View
            key={gym.id}
            style={[
              styles.gym,
              { backgroundColor: theme.raised, borderColor: selected ? theme.ink : theme.raised },
            ]}
          >
            <Press
              accessibilityLabel={`Climb at ${gym.name}`}
              accessibilityState={{ selected }}
              onPress={() => {
                setCurrentGym(gym.id);
                onPick?.();
              }}
              style={styles.pick}
            >
              <Text style={[styles.name, { color: theme.ink }]}>{gym.name}</Text>
              <ScaleRow gym={gym} />
              <Text style={[styles.text, { color: theme.soft }]}>
                {gym.rock ? `Outdoors on ${holdColors[gym.rock].name.toLowerCase()}, ` : ''}
                {gym.steps[0].label} to {gym.steps[gym.steps.length - 1].label}
              </Text>
            </Press>
            <Press
              accessibilityLabel={`Edit grades at ${gym.name}`}
              onPress={() => router.push({ pathname: '/gyms/[id]', params: { id: gym.id } })}
              outerStyle={{ alignSelf: 'flex-start' }}
              style={styles.edit}
            >
              <Text style={[styles.editText, { color: theme.ink }]}>Edit grades</Text>
            </Press>
          </View>
        );
      })}
      <Press
        onPress={() => {
          const id = addGym();
          setCurrentGym(id);
          router.push({ pathname: '/gyms/[id]', params: { id } });
        }}
        style={[styles.add, { borderColor: theme.ink }]}
      >
        <Text style={[styles.name, { color: theme.ink }]}>Add a gym or crag</Text>
      </Press>
    </>
  );
}

const styles = StyleSheet.create({
  gym: { borderRadius: 18, borderWidth: 3 },
  pick: { padding: 14, paddingBottom: 2, gap: 4 },
  name: { fontFamily: fonts.display, fontSize: 21 },
  text: { fontFamily: fonts.body, fontSize: 15 },
  edit: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' },
  editText: { fontFamily: fonts.bold, fontSize: 15, textDecorationLine: 'underline' },
  add: {
    minHeight: 58,
    borderRadius: 18,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
