import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fonts, useTheme } from '@/theme';
import { Icon } from './icon';
import { Press } from './press';

/** A page with a back button and a big title, for the account screens. */
export function FormPage({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      style={{ flex: 1, backgroundColor: theme.panel }}
      contentContainerStyle={[
        styles.page,
        { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 },
      ]}
    >
      <Press
        accessibilityLabel="Back"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))}
        outerStyle={{ alignSelf: 'flex-start', marginLeft: -10 }}
        style={styles.back}
      >
        <Icon name="left" color={theme.ink} />
      </Press>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
        {title}
      </Text>
      {children}
    </ScrollView>
  );
}

type FieldProps = TextInputProps & { label: string; error?: string; hint?: string };

export function Field({ label, error, hint, secureTextEntry, ...input }: FieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const note = error ?? hint;
  return (
    <View style={{ gap: 6 }}>
      <Text style={[styles.label, { color: theme.ink }]}>{label}</Text>
      <View
        style={[
          styles.box,
          {
            backgroundColor: theme.raised,
            borderColor: focused || error ? theme.ink : theme.raised,
          },
        ]}
      >
        <TextInput
          accessibilityLabel={note ? `${label}. ${note}` : label}
          placeholderTextColor={theme.soft}
          secureTextEntry={secureTextEntry && !visible}
          {...input}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={() => setFocused(false)}
          style={[styles.input, { color: theme.ink }]}
        />
        {secureTextEntry && (
          <Press
            accessibilityLabel={visible ? 'Hide password' : 'Show password'}
            onPress={() => setVisible(!visible)}
            style={styles.show}
          >
            <Text style={[styles.link, { color: theme.ink }]}>{visible ? 'Hide' : 'Show'}</Text>
          </Press>
        )}
      </View>
      {note && (
        <Text
          accessibilityLiveRegion="polite"
          style={[error ? styles.error : styles.text, { color: theme.ink }]}
        >
          {note}
        </Text>
      )}
    </View>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  quiet?: boolean;
  /** Read out instead of a label that is too short on its own. */
  name?: string;
};

export function BigButton({ label, onPress, quiet, name = label }: ButtonProps) {
  const theme = useTheme();
  return (
    <Press
      accessibilityLabel={name}
      onPress={onPress}
      style={[styles.button, { backgroundColor: quiet ? theme.raised : theme.ink }]}
    >
      <Text style={[styles.buttonText, { color: quiet ? theme.ink : theme.panel }]}>{label}</Text>
    </Press>
  );
}

export function TextLink({ label, onPress }: Pick<ButtonProps, 'label' | 'onPress'>) {
  const theme = useTheme();
  return (
    <Press onPress={onPress} outerStyle={{ alignSelf: 'center' }} style={styles.linkBox}>
      <Text style={[styles.link, { color: theme.ink }]}>{label}</Text>
    </Press>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, paddingHorizontal: 20, gap: 14 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.display, fontSize: 40, lineHeight: 46 },
  label: { fontFamily: fonts.bold, fontSize: 15 },
  box: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 2 },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    paddingHorizontal: 14,
    fontFamily: fonts.body,
    fontSize: 17,
  },
  show: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  error: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21 },
  button: {
    minHeight: 58,
    borderRadius: 29,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontFamily: fonts.display, fontSize: 20, textAlign: 'center' },
  linkBox: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' },
  link: { fontFamily: fonts.bold, fontSize: 15, textDecorationLine: 'underline' },
});
