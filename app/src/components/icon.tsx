import Svg, { Path } from 'react-native-svg';

const paths = {
  close: 'M6 6L18 18M18 6L6 18',
  plus: 'M12 5V19M5 12H19',
  minus: 'M5 12H19',
  up: 'M6 14L12 8L18 14',
  down: 'M6 10L12 16L18 10',
  left: 'M14 6L8 12L14 18',
  right: 'M10 6L16 12L10 18',
  wall: 'M5 5h.01M12 5h.01M19 5h.01M5 12h.01M12 12h.01M19 12h.01M5 19h.01M12 19h.01M19 19h.01',
  person: 'M12 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7ZM5 20c0-4 3-6 7-6s7 2 7 6',
  friends:
    'M8.5 11a3 3 0 1 0 0-6a3 3 0 0 0 0 6ZM2.5 19c0-3.5 2.5-5 6-5s6 1.5 6 5M15.5 5.2a3 3 0 0 1 0 5.6M17.5 14.3c2.5.5 4 2 4 4.7',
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
