import { Redirect } from 'expo-router';
import { StyleGuide } from '@/src/features/dev/StyleGuide';

/** The living style guide. Development builds only: a Play Store build goes home instead. */
export default function DevUiScreen() {
  return __DEV__ ? <StyleGuide /> : <Redirect href="/" />;
}
