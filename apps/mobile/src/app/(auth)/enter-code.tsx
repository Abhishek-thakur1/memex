import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { CODE_LENGTH, CodeInput } from '@/features/auth/components/CodeInput';
import { enterApp } from '@/features/auth/enter';
import { useCountdown, useRequestCode, useVerifyCode } from '@/features/auth/hooks';
import { pendingLogin } from '@/features/auth/pending';
import { fonts, sizes, space } from '@/theme';
import { Body, Button, Caption, Display, FormScreen, goBack, haptics, Header, Num } from '@/ui';

export default function EnterCodeScreen() {
  const [login] = useState(pendingLogin.get);
  // Opened without an email, from a link for example.
  if (!login) return <Redirect href="/sign-in" />;
  return <EnterCode email={login.email} resendIn={login.resendIn} />;
}

function EnterCode({ email, resendIn }: { email: string; resendIn: number }) {
  const [code, setCode] = useState('');
  const verify = useVerifyCode();
  const resend = useRequestCode();
  const { left, restart } = useCountdown(resendIn);

  const change = (next: string) => {
    if (verify.isPending) return;
    setCode(next);
    if (verify.isError && next !== '') verify.reset();
    if (next.length < CODE_LENGTH) return;
    verify.mutate(
      { email, code: next },
      {
        onSuccess: ({ user }) => {
          haptics.success();
          pendingLogin.set(null);
          if (user.username === null) router.replace('/setup-profile');
          else enterApp();
        },
        // Red and empty, ready for another try.
        onError: () => setCode(''),
      },
    );
  };

  return (
    <FormScreen
      header={<Header />}
      footer={
        <Caption style={styles.center}>Codes expire after 10 minutes. Never share yours.</Caption>
      }
    >
      <View style={styles.title}>
        <Display accessibilityRole="header">Check your inbox</Display>
        <Body color="text2">
          We sent a 6-digit code to <Body style={styles.strong}>{email}</Body>.{' '}
          <Body color="accent" style={styles.strong} accessibilityRole="link" onPress={goBack}>
            Change
          </Body>
        </Body>
      </View>
      <CodeInput
        value={code}
        onChange={change}
        state={verify.isSuccess ? 'good' : verify.isError ? 'bad' : 'typing'}
      />
      <View accessibilityLiveRegion="polite" style={styles.below}>
        {verify.isError && <Body color="loss">{verify.error.message}</Body>}
        {verify.isPending && <Body color="text2">Checking…</Body>}
        {left > 0 ? (
          <Body color="text3">
            Resend code in <Num variant="body">0:{String(left).padStart(2, '0')}</Num>
          </Body>
        ) : (
          <Button
            label={resend.isPending ? 'Sending…' : 'Resend code'}
            variant="secondary"
            compact
            busy={resend.isPending}
            style={styles.start}
            onPress={() =>
              resend.mutate(
                { email },
                {
                  onSuccess: ({ resendInSeconds }) => {
                    setCode('');
                    verify.reset();
                    restart(resendInSeconds);
                  },
                },
              )
            }
          />
        )}
        {resend.isError && <Body color="loss">{resend.error.message}</Body>}
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  title: { gap: space[8], paddingTop: space[16] },
  strong: { fontFamily: fonts.semibold },
  center: { textAlign: 'center' },
  below: { gap: space[12], minHeight: sizes.touch },
  start: { alignSelf: 'flex-start' },
});
