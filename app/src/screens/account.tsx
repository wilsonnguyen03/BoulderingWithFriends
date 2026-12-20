import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { BigButton, Field, FormPage, TextLink } from '@/components/form';
import { useEnterApp } from '@/components/use-enter-app';
import { useStore } from '@/data/store';
import { fonts, useTheme } from '@/theme';

const PASSWORD_MINIMUM = 8;
const emailProblem = (email: string) =>
  /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : 'Enter an email like name@example.com.';

/** Goes when accounts are real. Until then nobody should type a password they use elsewhere. */
function PreviewNote({ children }: { children: string }) {
  const theme = useTheme();
  return (
    <Text style={[styles.note, { color: theme.ink, borderColor: theme.soft }]}>
      Preview: {children}
    </Text>
  );
}

export function SignUp() {
  const { setUp, signUp, continueAsGuest } = useStore();
  const toSetup = () => router.replace('/setup');
  return (
    <FormPage title={setUp ? 'Save your wall' : 'Make an account'}>
      <AccountForm
        isNew
        button="Create account"
        onDone={() => {
          signUp();
          toSetup();
        }}
      />
      {!setUp && (
        <TextLink
          label="Skip, I just want to log a climb"
          onPress={() => {
            continueAsGuest();
            toSetup();
          }}
        />
      )}
      <TextLink label="I already have an account" onPress={() => router.replace('/log-in')} />
    </FormPage>
  );
}

export function LogIn() {
  const { setUp, logIn } = useStore();
  const leave = useEnterApp();
  return (
    <FormPage title="Welcome back">
      <AccountForm
        button="Log in"
        onDone={() => {
          logIn();
          leave(setUp ? 'back' : 'home');
        }}
      />
      <TextLink label="Forgot your password?" onPress={() => router.push('/forgot-password')} />
      <TextLink label="Make a new account" onPress={() => router.replace('/sign-up')} />
    </FormPage>
  );
}

type FormProps = { isNew?: boolean; button: string; onDone: () => void };

function AccountForm({ isNew, button, onDone }: FormProps) {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tried, setTried] = useState(false); // Errors wait until the button has been pressed.

  const emailError = emailProblem(email);
  const passwordError = isNew
    ? password.length < PASSWORD_MINIMUM
      ? `Use at least ${PASSWORD_MINIMUM} characters.`
      : undefined
    : password
      ? undefined
      : 'Enter your password.';
  const submit = () => {
    setTried(true);
    if (!emailError && !passwordError) onDone();
  };

  return (
    <>
      <PreviewNote>
        {isNew
          ? 'no account is made yet and nothing is saved. Please use a made-up password.'
          : 'nothing is checked yet. Any made-up login opens a sample climber’s wall.'}
      </PreviewNote>
      <BigButton label="Continue with Apple" onPress={onDone} />
      <BigButton quiet label="Continue with Google" onPress={onDone} />
      <Text style={[styles.or, { color: theme.ink }]}>or use your email</Text>
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={tried ? emailError : undefined}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        maxLength={254}
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={tried ? passwordError : undefined}
        hint={isNew ? `At least ${PASSWORD_MINIMUM} characters.` : undefined}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="go"
        onSubmitEditing={submit}
        maxLength={128}
      />
      <BigButton label={button} onPress={submit} />
    </>
  );
}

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
      <PreviewNote>no email is sent yet.</PreviewNote>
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
  or: { fontFamily: fonts.bold, fontSize: 15, textAlign: 'center' },
  note: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 21,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
});
