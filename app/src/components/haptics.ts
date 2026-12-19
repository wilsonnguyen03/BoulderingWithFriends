import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const play = (effect: () => Promise<void>) => {
  if (Platform.OS !== 'web') effect().catch(() => {}); // Never the only feedback, so failing is fine.
};

export const tick = () => play(Haptics.selectionAsync);
export const thud = () => play(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
export const slam = () => play(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy));
