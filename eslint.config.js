import shared from '@platform/config/eslint';

export default [
  ...shared,
  { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } },
  // The one place that may import the Prisma client (DB-005).
  {
    files: ['packages/db/**'],
    rules: { 'no-restricted-imports': 'off', 'no-restricted-syntax': 'off' },
  },
];
