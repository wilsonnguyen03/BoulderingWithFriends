import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fonts, useTheme } from '@/theme';
import { BigButton, Field } from './form';

const PASSWORD_MINIMUM = 8;
export const emailProblem = (email: string) =>
  /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : 'Enter an email like name@example.com.';

export type AccountMoment = 'email' | 'password' | 'problem';

type Props = {
  isNew?: boolean;
  onDone: () => void;
  /** What the person is doing, for anything on the page that reacts to it. */
  onMoment?: (moment: AccountMoment) => void;
};

/** Apple, Google or email, short enough to fit on one page. */
export function AccountForm({ isNew, onDone, onMoment }: Props) {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string>();

  const passwordProblem = () => {
    if (!password) return isNew ? 'Choose a password.' : 'Enter your password.';
    if (isNew && password.length < PASSWORD_MINIMUM)
      return `Use at least ${PASSWORD_MINIMUM} characters for the password.`;
  };
  const submit = () => {
    const found = emailProblem(email) ?? passwordProblem();
    setProblem(found);
    if (found) onMoment?.('problem');
    else onDone();
  };

  return (
    <View style={{ gap: 10 }}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <BigButton label="Apple" name="Continue with Apple" onPress={onDone} />
        </View>
        <View style={{ flex: 1 }}>
          <BigButton quiet label="Google" name="Continue with Google" onPress={onDone} />
        </View>
      </View>
      <Field
        label="Email"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          setProblem(undefined);
        }}
        onFocus={() => onMoment?.('email')}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        maxLength={254}
      />
      <Field
        label="Password"
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          setProblem(undefined);
        }}
        onFocus={() => onMoment?.('password')}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="go"
        onSubmitEditing={submit}
        maxLength={128}
      />
      {/* One line that is either the preview note or the problem, so the page never grows.
          The note goes when accounts are real. */}
      <Text
        accessibilityLiveRegion="polite"
        style={[styles.note, { color: theme.ink, fontFamily: problem ? fonts.bold : fonts.body }]}
      >
        {problem ?? 'Preview: not a real account yet. Make up a password.'}
      </Text>
      <BigButton label={isNew ? 'Create account' : 'Log in'} onPress={submit} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  note: { fontSize: 14, lineHeight: 19 },
});
