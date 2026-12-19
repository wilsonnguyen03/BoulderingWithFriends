import Svg, { Path } from 'react-native-svg';

const paths = {
  close: 'M6 6L18 18M18 6L6 18',
  plus: 'M12 5V19M5 12H19',
  minus: 'M5 12H19',
  up: 'M6 14L12 8L18 14',
  down: 'M6 10L12 16L18 10',
  photo: 'M4 7H20V18H4ZM6 16L10.5 11L14 15L16 13L18.5 16',
};

export function Icon({ name, color, size = 24 }: { name: keyof typeof paths; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        stroke={color}
        strokeWidth={2.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
