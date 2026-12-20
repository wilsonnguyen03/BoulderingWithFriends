import { useId } from 'react';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Polygon } from 'react-native-svg';

import { holdColors, isRock, useTheme, type HoldColorId } from '@/theme';
import { extentOf, holdPath, outlineOf, type HoldShape } from './hold-shape';

type Props = {
  color: HoldColorId;
  shape: HoldShape;
  difficulty: number;
  size: number;
  /** More attempts leave more chalk. One attempt leaves none. */
  attempts?: number;
  glossy?: boolean;
  bolt?: boolean;
};

export function Hold({ color, shape, difficulty, size, attempts = 1, glossy, bolt = true }: Props) {
  const theme = useTheme();
  const clip = `hold-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const rock = isRock(color);
  const { face, side } = holdColors[color];
  const { seed } = shape;
  const radii = outlineOf(shape, difficulty, rock);
  const { rx, up, down } = extentOf(radii);
  const outline = holdPath(radii, rock);
  const smudges = Math.min(7, Math.max(0, attempts - 1));
  const chalk = color === 'white' || color === 'limestone' ? '#B9C8D0' : '#FFFFFF';

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <ClipPath id={clip}>
          <Path d={outline} />
        </ClipPath>
      </Defs>
      <Path d={holdPath(radii, rock, 8)} fill={theme.shadow} />
      <Path d={holdPath(radii, rock, 4)} fill={side} />
      <Path d={outline} fill={face} />
      <G clipPath={`url(#${clip})`}>
        {rock ? (
          <RockFace seed={seed} side={side} />
        ) : (
          <Ellipse
            cx={42}
            cy={48 - up * 31}
            rx={rx * 36}
            ry={up * 16}
            fill="#FFFFFF"
            opacity={color === 'black' ? 0.1 : 0.2}
          />
        )}
        {Array.from({ length: smudges }, (_, i) => {
          const angle = seed + i * 2.4;
          const x = 50 + Math.cos(angle) * rx * 28;
          const y = 48 + Math.sin(angle) * (Math.sin(angle) < 0 ? up : down) * 26;
          return (
            <Ellipse
              key={i}
              cx={x}
              cy={y}
              rx={5 + ((seed + i * 5) % 8)}
              ry={2 + ((seed + i * 3) % 4)}
              transform={`rotate(${-25 + ((seed + i * 17) % 50)} ${x} ${y})`}
              fill={chalk}
              opacity={rock ? 0.6 : 0.42}
            />
          );
        })}
      </G>
      {shape.family === 'pocket' && <Pockets fill={side} />}
      {glossy && !rock && (
        <Path
          d={`M${50 - rx * 30} ${48 - up * 12}Q${50 - rx * 26} ${48 - up * 31} ${50 - rx * 4} ${48 - up * 32}`}
          stroke="#FFFFFF"
          strokeWidth={4.5}
          strokeLinecap="round"
          fill="none"
          opacity={0.95}
        />
      )}
      {glossy && rock && (
        // Rock doesn't shine, so a flash gets a glint instead.
        <Path
          d="M0-13Q1.5-1.5 13 0Q1.5 1.5 0 13Q-1.5 1.5-13 0Q-1.5-1.5 0-13Z"
          transform={`translate(${50 - rx * 22} ${48 - up * 20})`}
          fill="#FFFFFF"
        />
      )}
      {bolt && !rock && (
        <>
          <Circle cx={50} cy={48} r={7.5} fill={side} />
          <Polygon points="50,42.8 54.5,45.4 54.5,50.6 50,53.2 45.5,50.6 45.5,45.4" fill="#D5DEE3" />
          <Circle cx={50} cy={48} r={2} fill="#4A5B67" />
        </>
      )}
    </Svg>
  );
}

/** Finger holes, set above the bolt and the grade. */
export function Pockets({ fill }: { fill: string }) {
  return (
    <>
      <Ellipse cx={39} cy={28} rx={7.5} ry={6} fill={fill} />
      <Ellipse cx={60} cy={27} rx={6.5} ry={5.5} fill={fill} />
    </>
  );
}

/** Two broken planes, a crack and some grit. Sits inside the hold's clip path. */
export function RockFace({ seed, side }: { seed: number; side: string }) {
  const lean = (seed % 24) - 12;
  return (
    <>
      <Path
        d={`M0 0H100V${30 + lean / 2}L${68 + lean} ${36 - lean / 3}L${44 + lean} ${27 + lean / 4}L0 ${46 + lean / 2}Z`}
        fill="#FFFFFF"
        opacity={0.2}
      />
      <Path d={`M100 ${40 - lean / 2}L${70 - lean} 70L${80 - lean / 2} 100H100Z`} fill={side} opacity={0.28} />
      <Path
        d={`M${24 + lean} 100L${32 + lean / 2} 70L${26 + lean} 60L${35 + lean} 46`}
        stroke={side}
        strokeWidth={1.8}
        strokeLinejoin="round"
        fill="none"
        opacity={0.75}
      />
      {Array.from({ length: 9 }, (_, i) => (
        <Circle
          key={i}
          cx={14 + ((seed * 7 + i * 31) % 72)}
          cy={18 + ((seed * 3 + i * 23) % 60)}
          r={0.8 + (i % 3) * 0.4}
          fill={side}
          opacity={0.6}
        />
      ))}
    </>
  );
}
