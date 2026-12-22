import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Placeholder } from '@/lib/Placeholder';
import { space } from '@/theme';
import { Button, Screen } from '@/ui';

// M1: email field → POST /auth/otp/request → 6-digit code → POST /auth/otp/verify
// → store tokens (SecureStore) → onboarding (display name, terms, 18+ confirm).
export default function SignInScreen() {
  return (
    <Screen edges={['bottom']}>
      <Placeholder title="Sign in" note="Email one-time code — M1" />
      {/* TODO(brick-1): remove when real sign-in lands. It only keeps this screen from being a dead end. */}
      <View style={styles.temporary}>
        <Button label="Continue to app" onPress={() => router.replace('/')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ temporary: { padding: space[24] } });
