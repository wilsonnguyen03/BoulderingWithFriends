import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Hold } from '@/components/hold';
import { Press } from '@/components/press';
import { difficultyAt } from '@/data/grades';
import { useStore } from '@/data/store';
import { fonts, useTheme } from '@/theme';

export function GymPicker() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { gyms, currentGym, setCurrentGym, addGym } = useStore();

  return (
    <ScrollView
      style={{ backgroundColor: theme.panel }}
      contentContainerStyle={[
        styles.body,
        { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 },
      ]}
    >
      <Text style={[styles.title, { color: theme.ink }]}>Where are you climbing?</Text>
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
                router.back();
              }}
              style={styles.pick}
            >
              <Text style={[styles.name, { color: theme.ink }]}>{gym.name}</Text>
              <View style={styles.scale}>
                {gym.steps.map((step, i) => (
                  <View key={step.id} style={{ marginRight: -6 }}>
                    <Hold
                      color={step.colorId ?? 'grey'}
                      difficulty={difficultyAt(i, gym.steps.length)}
                      size={34}
                      seed={i * 7}
                      bolt={false}
                    />
                  </View>
                ))}
              </View>
              <Text style={[styles.text, { color: theme.soft }]}>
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
        onPress={() => router.push({ pathname: '/gyms/[id]', params: { id: addGym() } })}
        style={[styles.add, { borderColor: theme.ink }]}
      >
        <Text style={[styles.name, { color: theme.ink }]}>Add a gym</Text>
      </Press>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 16, gap: 12 },
  title: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, marginBottom: 6 },
  gym: { borderRadius: 18, borderWidth: 3 },
  pick: { padding: 14, paddingBottom: 2, gap: 4 },
  name: { fontFamily: fonts.display, fontSize: 21 },
  scale: { flexDirection: 'row', flexWrap: 'wrap' },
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
