// Правила линтера Expo (React, хуки, импорты). Запуск: npm run lint
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*', 'supabase/*'],
  },
  {
    files: ['**/__tests__/**', 'jest.setup.js'],
    languageOptions: { globals: { jest: 'readonly' } },
    // jest.mock поднимается выше импортов, поэтому внутри него допустим require
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
]);
