import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { emailProblem } from '@/components/account-form';
import { BigButton, Field, FormPage, TextLink } from '@/components/form';
import { fonts, useTheme } from '@/theme';

export function ForgotPassword() {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);
  const error = emailProblem(email);
  const send = () => {
    setTried(true);
    if (!error) setSent(true);
  };

  return (
    <FormPage title={sent ? 'Check your email' : 'Forgot your password?'}>
      <Text style={[styles.text, { color: theme.ink }]}>Preview: no email is sent yet.</Text>
      {sent ? (
        <>
          <Text style={[styles.text, { color: theme.ink }]}>
            If {email.trim()} has an account, a link to choose a new password is on its way.
          </Text>
          <BigButton label="Back to log in" onPress={() => router.dismissTo('/log-in')} />
          <TextLink label="Use a different email" onPress={() => setSent(false)} />
        </>
      ) : (
        <>
          <Text style={[styles.text, { color: theme.ink }]}>
            Enter your email and we’ll send a link to choose a new one.
          </Text>
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            error={tried ? error : undefined}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            returnKeyType="send"
            onSubmitEditing={send}
            maxLength={254}
          />
          <BigButton label="Send the link" onPress={send} />
        </>
      )}
    </FormPage>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: fonts.body, fontSize: 17, lineHeight: 24 },
});
