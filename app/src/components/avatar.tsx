import { Text, View } from 'react-native';

import type { Person } from '@/data/types';
import { fonts, holdColors } from '@/theme';
import { Hold } from './hold';
import { seedFrom } from './hold-shape';

/** Everyone gets their own hold instead of a round photo. */
export function Avatar({ person, size }: { person: Person; size: number }) {
  return (
    <View style={{ width: size, height: size }} importantForAccessibility="no-hide-descendants">
      <Hold
        color={person.color}
        shape={{ family: person.family, seed: seedFrom(person.id) }}
        difficulty={0}
        size={size}
        bolt={false}
        texture={false}
      />
      <Text
        allowFontScaling={false}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: size * 0.24,
          textAlign: 'center',
          lineHeight: size * 0.48,
          fontFamily: fonts.display,
          fontSize: size * 0.4,
          color: holdColors[person.color].on,
        }}
      >
        {Array.from(person.name)[0] ?? ''}
      </Text>
    </View>
  );
}
