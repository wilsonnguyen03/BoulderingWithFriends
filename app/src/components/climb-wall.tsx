import { router } from 'expo-router';
import { View } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';

import type { Climb } from '@/data/types';
import { isRock } from '@/theme';
import { GradeTag } from './grade-tag';
import { Hold } from './hold';
import { extentOf, outlineOf } from './hold-shape';
import { Press } from './press';
import { Stickers } from './stickers';
import { WallSurface } from './wall-surface';

const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
const resultWord = { flash: 'flashed', sent: 'sent', project: 'not yet' };

type Props = {
  climbs: Climb[];
  width: number;
  /** A grade to bring forward while the rest fade back. */
  highlight: string | null;
  outdoors: boolean;
};

export function ClimbWall({ climbs, width, highlight, outdoors }: Props) {
  const reduced = useReducedMotion();
  // A quiet day gets bigger holds, so the wall never looks abandoned.
  const roomy = climbs.length <= 6;
  const gap = width / (roomy ? 6 : 8);
  const size = gap * 1.85;

  // Alternate rows are offset like real T-nuts, so holds always sit on the bolt grid.
  const rows = roomy
    ? [
        [1, 3, 5],
        [2, 4],
      ]
    : [
        [1, 3, 5, 7],
        [2, 4, 6],
      ];
  const spots: { x: number; y: number }[] = [];
  for (let row = 0; spots.length < climbs.length; row++) {
    for (const column of rows[row % 2]) {
      spots.push({ x: column * gap, y: gap * (1.5 + row * 2) });
    }
  }
  const last = climbs.length > 0 ? spots[climbs.length - 1].y : 0;
  const height = Math.max(last + gap * 1.5, 280);

  return (
    <View style={{ height }}>
      <WallSurface width={width} height={height} gap={gap} outdoors={outdoors} />
      {climbs.map((climb, i) => {
        const { label, difficulty } = climb.grade;
        const dimmed = highlight !== null && label !== highlight;
        const popped = highlight !== null && !dimmed;
        const { down } = extentOf(outlineOf(climb.shape, difficulty, isRock(climb.holdColor)));
        const tilt = climb.result === 'project' ? 13 : (climb.shape.seed % 13) - 6;
        const tries = `${climb.attempts} ${climb.attempts === 1 ? 'try' : 'tries'}`;
        return (
          <Animated.View
            key={climb.id}
            style={{
              position: 'absolute',
              left: spots[i].x - size / 2,
              top: spots[i].y - size / 2,
              zIndex: popped ? 1 : 0,
              opacity: dimmed ? 0.2 : 1,
              transform: [{ scale: popped && !reduced ? 1.14 : 1 }],
              transitionProperty: ['opacity', 'transform'],
              transitionDuration: 180,
              transitionTimingFunction: EASE_OUT,
            }}
          >
            <Press
              accessibilityLabel={`${label}, ${resultWord[climb.result]}, ${tries}${climb.campus ? ', campus' : ''}`}
              onPress={() => router.push({ pathname: '/climb/[id]', params: { id: climb.id } })}
              style={{ width: size, height: size, alignItems: 'center' }}
            >
              <View style={{ transform: [{ rotate: `${tilt}deg` }] }}>
                <Hold
                  color={climb.holdColor}
                  shape={climb.shape}
                  difficulty={difficulty}
                  size={size}
                  attempts={climb.attempts}
                  glossy={climb.result === 'flash'}
                />
              </View>
              <View style={{ position: 'absolute', top: size * (0.46 + Math.max(down, 0.35) * 0.4) }}>
                <GradeTag grade={climb.grade} />
              </View>
              <Stickers climb={climb} size={size} />
            </Press>
          </Animated.View>
        );
      })}
    </View>
  );
}
