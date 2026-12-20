import { View } from 'react-native';

import { difficultyAt } from '@/data/grades';
import type { Gym } from '@/data/types';
import { Hold } from './hold';
import { scaleShapes, seedFrom } from './hold-shape';

/** A place's whole grade range at a glance. */
export function ScaleRow({ gym }: { gym: Gym }) {
  const shapes = scaleShapes(gym.steps.length, seedFrom(gym.id));
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {gym.steps.map((step, i) => (
        <View key={step.id} style={{ marginRight: -6 }}>
          <Hold
            color={step.colorId ?? gym.rock ?? 'grey'}
            difficulty={difficultyAt(i, gym.steps.length)}
            shape={shapes[i]}
            size={34}
            bolt={false}
          />
        </View>
      ))}
    </View>
  );
}
