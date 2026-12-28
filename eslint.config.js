const expoConfig = require('eslint-config-expo/flat');

module.exports = [
  ...expoConfig,
  {
    ignores: ['node_modules/**', 'archive/**', '.expo/**', 'dist/**'],
  },
  {
    rules: {
      'no-console': 'error',
    },
  },
];
