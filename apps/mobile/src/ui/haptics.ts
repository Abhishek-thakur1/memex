import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

// Phones without a vibrator reject these calls. Feedback is optional, so ignore that.
const quietly = (p: Promise<void>) => {
  p.catch(() => {});
};

/** One place for touch feedback. Never call these on scroll. */
export const haptics = {
  /** Chips, tabs, toggles. */
  selection: () => quietly(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Each point passed while scrubbing a chart: the lightest tick available. */
  tick: () =>
    quietly(
      Platform.OS === 'android'
        ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Clock_Tick)
        : Haptics.selectionAsync(),
    ),
  /** Buttons that confirm something. */
  confirm: () => quietly(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** A completed trade. */
  success: () => quietly(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
};
