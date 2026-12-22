import * as SecureStore from 'expo-secure-store';

const KEY = 'memex.onboardingSeen';

/**
 * Whether onboarding has been finished or skipped on this phone. Synchronous, so the first
 * screen is the right one and Home never flashes. If storage can't be read, showing onboarding
 * again is the harmless choice.
 */
export function hasSeenOnboarding(): boolean {
  try {
    return SecureStore.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function markOnboardingSeen(): void {
  try {
    SecureStore.setItem(KEY, '1');
  } catch {
    // It will show once more next time. Not worth interrupting anyone for.
  }
}

/** For the dev screen's "Replay onboarding". */
export const forgetOnboarding = () => SecureStore.deleteItemAsync(KEY);
