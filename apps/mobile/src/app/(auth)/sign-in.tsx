import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { OtpRequest } from '@memex/shared';
import { Logo } from '@/features/auth/components/Logo';
import { useRequestCode } from '@/features/auth/hooks';
import { pendingLogin } from '@/features/auth/pending';
import { space } from '@/theme';
import { Body, Button, Caption, Display, FormScreen, Header, TextField } from '@/ui';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const request = useRequestCode();
  const address = OtpRequest.safeParse({ email: email.trim() });

  const send = () => {
    if (!address.success || request.isPending) return;
    request.mutate(address.data, {
      onSuccess: ({ resendInSeconds }) => {
        pendingLogin.set({ email: address.data.email, resendIn: resendInSeconds });
        router.push('/enter-code');
      },
    });
  };

  return (
    <FormScreen
      header={<Header onBack={() => router.replace('/onboarding')} />}
      footer={
        <>
          <Button
            label={request.isPending ? 'Sending…' : 'Send code'}
            disabled={!address.success}
            busy={request.isPending}
            onPress={send}
          />
          <Caption style={styles.center}>
            By continuing you agree to the{' '}
            <Caption
              accessibilityRole="link"
              style={styles.link}
              onPress={() => router.push('/legal/terms')}
            >
              Terms
            </Caption>{' '}
            and{' '}
            <Caption
              accessibilityRole="link"
              style={styles.link}
              onPress={() => router.push('/legal/privacy')}
            >
              Privacy Policy
            </Caption>
            .{'\n'}Virtual coins only · 18+
          </Caption>
        </>
      }
    >
      <Logo />
      <View style={styles.title}>
        <Display accessibilityRole="header">What’s your email?</Display>
        <Body color="text2">No password to remember. We’ll send you a 6-digit code.</Body>
      </View>
      <TextField
        label="Email"
        placeholder="you@example.com"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          if (request.isError) request.reset();
        }}
        onSubmitEditing={send}
        editable={!request.isPending}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        returnKeyType="send"
        tone={request.isError ? 'bad' : address.success ? 'good' : 'plain'}
        hint={
          request.isError
            ? `${request.error.message} Try again.`
            : address.success
              ? '✓ Looks good'
              : undefined
        }
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  title: { gap: space[8] },
  center: { textAlign: 'center' },
  link: { textDecorationLine: 'underline' },
});
