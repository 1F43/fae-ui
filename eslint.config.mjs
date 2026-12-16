/** Checks TypeScript and React hook usage while allowing deliberately partial test doubles. */

import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';

export default defineConfig({
  files: ['src/**/*.{ts,tsx}'],
  extends: [js.configs.recommended, tseslint.configs.recommended],
  plugins: { 'react-hooks': reactHooks },
  rules: {
    'react-hooks/rules-of-hooks': 'error',
    '@typescript-eslint/no-unused-expressions': ['error', { allowTernary: true }],
    '@typescript-eslint/no-unused-vars': ['error', {
      argsIgnorePattern: '^_', varsIgnorePattern: '^_|^React$', caughtErrorsIgnorePattern: '^_',
    }],
  },
}, {
  files: ['src/**/__tests__/**/*.{ts,tsx}'],
  rules: {
    // Test doubles deliberately model partial browser and third-party implementations.
    '@typescript-eslint/no-explicit-any': 'off',
  },
});
