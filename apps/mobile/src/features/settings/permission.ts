import { PermissionsAndroid, Platform } from 'react-native';

/**
 * Shows Android's own notification prompt. Android 12 and older have none: they allow
 * notifications from the start. Push itself, and iOS, arrive with brick 6.
 */
export async function askForNotifications(): Promise<void> {
  if (Platform.OS !== 'android' || Platform.Version < 33) return;
  try {
    await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS');
  } catch {
    // They can still turn it on in the phone's settings.
  }
}
