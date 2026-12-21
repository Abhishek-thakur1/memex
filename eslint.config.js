// One ESLint config for the whole repo (flat config).
// - TypeScript rules everywhere
// - Expo's React Native rules only in apps/mobile
// - eslint-config-prettier last, so formatting is Prettier's job alone
import { createRequire } from 'node:module';
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import expo from 'eslint-config-expo/flat.js';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// eslint-config-expo asks for the "typescript" import resolver by name. In a workspace that
// resolver sits under eslint-config-expo's own node_modules, so the name lookup from the repo
// root finds the TypeScript compiler instead and crashes. Point it at Expo's copy by path.
const expoRequire = createRequire(
  createRequire(import.meta.url).resolve('eslint-config-expo/flat.js'),
);
const tsResolver = expoRequire.resolve('eslint-import-resolver-typescript');
const mobile = expo.map((c) => {
  const resolver = c.settings?.['import/resolver'];
  if (!resolver || !('typescript' in resolver)) return c;
  const rest = { ...resolver };
  delete rest.typescript;
  return {
    ...c,
    settings: {
      ...c.settings,
      'import/resolver': {
        ...rest,
        [tsResolver]: {
          project: 'apps/mobile/tsconfig.json',
          // Same as Metro and apps/mobile/tsconfig.json: @memex/shared resolves to its source.
          conditionNames: ['react-native', 'types', 'import', 'require', 'default'],
        },
      },
    },
  };
});

export default defineConfig([
  globalIgnores([
    '**/node_modules/',
    '**/dist/',
    '**/.expo/',
    'apps/mobile/android/',
    'apps/mobile/ios/',
    'apps/mobile/expo-env.d.ts',
  ]),

  { files: ['**/*.{js,mjs,cjs,ts,tsx}'], extends: [js.configs.recommended] },
  { files: ['**/*.{ts,tsx}'], extends: [tseslint.configs.recommended] },

  // Node code: API, worker, shared schemas, repo tooling
  {
    files: ['apps/api/**', 'packages/shared/**', '*.{js,mjs,cjs}'],
    languageOptions: { globals: globals.node },
  },

  // Mobile app
  { basePath: 'apps/mobile', extends: [mobile] },

  prettier,
]);
