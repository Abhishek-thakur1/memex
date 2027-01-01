import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from 'expo-router';
import { focusManager } from '@tanstack/react-query';

/** Tells TanStack Query when the app is in the background, where nothing should poll. */
export function useAppFocus() {
  useEffect(() => {
    focusManager.setFocused(AppState.currentState !== 'background');
    const listener = AppState.addEventListener('change', (state) =>
      focusManager.setFocused(state === 'active'),
    );
    return () => listener.remove();
  }, []);
}

/** How often to ask again: every 5 seconds on the screen you are looking at, otherwise never. */
export const usePollInterval = () => (useIsFocused() ? 5_000 : (false as const));
