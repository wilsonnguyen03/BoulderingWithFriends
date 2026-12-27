import { router, usePathname } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fonts, useTheme } from '@/theme';
import { Icon } from './icon';
import { Press } from './press';

/** Space a tab screen leaves at the bottom so content can scroll clear of the bar. */
export const TAB_BAR_SPACE = 100;

export function TabBar() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 14) }]}
    >
      <Tab href="/" label="My wall" icon="wall" />
      <Press
        onPress={() => router.push('/log')}
        outerStyle={{ flex: 1 }}
        style={[styles.log, { backgroundColor: theme.ink }]}
      >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[styles.logText, { color: theme.panel }]}
        >
          Log a climb
        </Text>
      </Press>
      <Tab href="/feed" label="Friends" icon="friends" />
    </View>
  );
}

type TabProps = { href: '/' | '/feed'; label: string; icon: 'wall' | 'friends' };

function Tab({ href, label, icon }: TabProps) {
  const theme = useTheme();
  const selected = usePathname() === href;
  return (
    <Press
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={() => router.navigate(href)}
      style={[
        styles.tab,
        { backgroundColor: theme.raised, borderColor: selected ? theme.ink : theme.raised },
      ]}
    >
      <Icon name={icon} color={theme.ink} size={22} />
      <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.label, { color: theme.ink }]}>
        {label}
      </Text>
    </Press>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
  },
  tab: {
    width: 76,
    height: 60,
    borderRadius: 20,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontFamily: fonts.bold, fontSize: 12 },
  log: {
    height: 60,
    borderRadius: 30,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logText: { fontFamily: fonts.display, fontSize: 23 },
});
