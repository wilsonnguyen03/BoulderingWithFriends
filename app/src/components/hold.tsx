import { useId } from 'react';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Polygon } from 'react-native-svg';

import { holdColors, useTheme, type HoldColorId } from '@/theme';
import { holdExtent, holdPath } from './hold-shape';

type Props = {
  color: HoldColorId;
  difficulty: number;
  size: number;
  seed?: number;
  /** More attempts leave more chalk. One attempt leaves none. */
  attempts?: number;
  glossy?: boolean;
  bolt?: boolean;
};

export function Hold({ color, difficulty, size, seed = 0, attempts = 1, glossy, bolt = true }: Props) {
  const theme = useTheme();
  const clip = `hold-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { face, side } = holdColors[color];
  const { rx, ry } = holdExtent(difficulty);
  const outline = holdPath(difficulty, seed);
  const smudges = Math.min(7, Math.max(0, attempts - 1));
  const chalk = color === 'white' ? '#C9D6DD' : '#FFFFFF';

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <ClipPath id={clip}>
          <Path d={outline} />
        </ClipPath>
      </Defs>
      <Path d={holdPath(difficulty, seed, 8)} fill={theme.shadow} />
      <Path d={holdPath(difficulty, seed, 4)} fill={side} />
      <Path d={outline} fill={face} />
      <G clipPath={`url(#${clip})`}>
        <Ellipse
          cx={40}
          cy={48 - ry * 30}
          rx={rx * 36}
          ry={ry * 17}
          fill="#FFFFFF"
          opacity={color === 'black' ? 0.1 : 0.2}
        />
        {Array.from({ length: smudges }, (_, i) => {
          const angle = seed + i * 2.4;
          return (
            <Ellipse
              key={i}
              cx={50 + Math.cos(angle) * rx * 28}
              cy={48 + Math.sin(angle) * ry * 26}
              rx={5 + ((seed + i * 5) % 8)}
              ry={2 + ((seed + i * 3) % 4)}
              transform={`rotate(${-25 + ((seed + i * 17) % 50)} ${50 + Math.cos(angle) * rx * 28} ${48 + Math.sin(angle) * ry * 26})`}
              fill={chalk}
              opacity={0.42}
            />
          );
        })}
      </G>
      {glossy && (
        <Path
          d={`M${50 - rx * 30} ${48 - ry * 12}Q${50 - rx * 26} ${48 - ry * 31} ${50 - rx * 4} ${48 - ry * 32}`}
          stroke="#FFFFFF"
          strokeWidth={4.5}
          strokeLinecap="round"
          fill="none"
          opacity={0.95}
        />
      )}
      {bolt && (
        <>
          <Circle cx={50} cy={48} r={7.5} fill={side} />
          <Polygon points="50,42.8 54.5,45.4 54.5,50.6 50,53.2 45.5,50.6 45.5,45.4" fill="#D5DEE3" />
          <Circle cx={50} cy={48} r={2} fill="#4A5B67" />
        </>
      )}
    </Svg>
  );
}
