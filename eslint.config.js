import shared from '@platform/config/eslint';

export default [
  ...shared,
  { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } },
];
