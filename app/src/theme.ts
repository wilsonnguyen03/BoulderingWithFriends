import { useColorScheme } from 'react-native';

export const fonts = {
  display: 'BagelFatOne_400Regular',
  body: 'Figtree_500Medium',
  bold: 'Figtree_700Bold',
} as const;

/** Route colours. `name` is always shown or announced alongside the colour itself. */
export const holdColors = {
  red: { name: 'Red', face: '#E5383B', side: '#A82328', on: '#FFFFFF' },
  orange: { name: 'Orange', face: '#F9812A', side: '#BF5A12', on: '#1D2B36' },
  yellow: { name: 'Yellow', face: '#FFC928', side: '#C99505', on: '#1D2B36' },
  green: { name: 'Green', face: '#2FA84F', side: '#1D7435', on: '#1D2B36' },
  blue: { name: 'Blue', face: '#2176E8', side: '#1553AB', on: '#FFFFFF' },
  purple: { name: 'Purple', face: '#7B4BC4', side: '#54308C', on: '#FFFFFF' },
  pink: { name: 'Pink', face: '#F565A6', side: '#BC3D77', on: '#1D2B36' },
  black: { name: 'Black', face: '#39444C', side: '#1A2126', on: '#FFFFFF' },
  white: { name: 'White', face: '#FFFFFF', side: '#AEBCC4', on: '#1D2B36' },
  grey: { name: 'Grey', face: '#94A3AD', side: '#677681', on: '#1D2B36' },
  // Real rock, for outdoor climbs.
  sandstone: { name: 'Sandstone', face: '#DDA15E', side: '#A66E33', on: '#1D2B36' },
  granite: { name: 'Granite', face: '#B4B2B5', side: '#7C7A80', on: '#1D2B36' },
  basalt: { name: 'Basalt', face: '#5C6670', side: '#363E46', on: '#FFFFFF' },
  limestone: { name: 'Limestone', face: '#E3DAC3', side: '#AC9F82', on: '#1D2B36' },
} as const;

export type HoldColorId = keyof typeof holdColors;
export const rockIds = ['sandstone', 'granite', 'basalt', 'limestone'] as const;
export type RockId = (typeof rockIds)[number];
export const isRock = (id: HoldColorId): id is RockId =>
  (rockIds as readonly string[]).includes(id);
/** Plastic colours only: the ones a gym can set routes in. */
export const holdColorIds = (Object.keys(holdColors) as HoldColorId[]).filter((id) => !isRock(id));

const light = {
  panel: '#DCE4E8',
  raised: '#F3F7F8',
  ink: '#1D2B36',
  soft: '#4A5B67',
  bolt: '#B9C6CD',
  shadow: 'rgba(29,43,54,0.16)',
  chalk: '#FFFFFF',
  dark: false,
};
const dark: Theme = {
  panel: '#1B2A33',
  raised: '#263944',
  ink: '#EAF1F3',
  soft: '#A9BAC4',
  bolt: '#31444F',
  shadow: 'rgba(0,0,0,0.3)',
  chalk: '#EAF1F3',
  dark: true,
};
export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

/** Blend two #RRGGBB colours. `amount` 0 gives `a`, 1 gives `b`. */
export function mix(a: string, b: string, amount: number) {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return (
    '#' +
    [0, 1, 2]
      .map((i) =>
        Math.round(channel(a, i) * (1 - amount) + channel(b, i) * amount)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

/** The route colour "flooding the room": a pale tint over the panel. */
export function roomTint(theme: Theme, color: HoldColorId) {
  return mix(theme.panel, holdColors[color].face, theme.dark ? 0.2 : 0.3);
}
