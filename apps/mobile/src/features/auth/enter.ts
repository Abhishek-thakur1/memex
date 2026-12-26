import { router } from 'expo-router';

/** Leaves the sign-in screens behind, so back from Home closes the app instead. */
export function enterApp() {
  if (router.canDismiss()) router.dismissAll();
  router.replace('/');
}
