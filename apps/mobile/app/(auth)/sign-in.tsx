import { Placeholder } from '@/src/lib/Placeholder';

// M1: email field → POST /auth/otp/request → 6-digit code → POST /auth/otp/verify
// → store tokens (SecureStore) → onboarding (display name, terms, 18+ confirm).
export default function SignInScreen() {
  return <Placeholder title="Sign in" note="Email one-time code — M1" />;
}
