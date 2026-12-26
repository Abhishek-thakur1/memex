import type { ExpoConfig } from 'expo/config';

// Same value as colors.ink in src/theme/colors.ts; change both together.
const INK = '#0B0B0F';

const config: ExpoConfig = {
  name: 'MemeX',
  slug: 'memex',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'memex',
  userInterfaceStyle: 'dark',
  backgroundColor: INK,
  ios: {
    icon: './assets/expo.icon',
  },
  android: {
    package: 'com.abhishekthakur.memex',
    adaptiveIcon: {
      backgroundColor: INK,
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    // Asked for only after "Allow notifications" is tapped.
    permissions: ['android.permission.POST_NOTIFICATIONS'],
  },
  web: {
    output: 'server',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: INK,
        image: './assets/images/splash-icon.png',
        imageWidth: 76,
      },
    ],
    'expo-secure-store',
    [
      'expo-image-picker',
      {
        photosPermission: 'MemeX needs your photos so you can pick a meme to list.',
        cameraPermission: 'MemeX needs the camera so you can photograph a meme to list.',
        microphonePermission: false,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
