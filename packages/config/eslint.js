import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/.next/**',
      '**/.turbo/**',
      '**/dist/**',
      '**/coverage/**',
      '**/next-env.d.ts',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  { languageOptions: { parserOptions: { projectService: true } } },
  { files: ['**/*.{js,mjs,cjs}'], extends: [tseslint.configs.disableTypeChecked] },
  {
    // DB-005, T-P0-08: tenant data goes through withTenant() from @platform/db (D-045).
    // packages/db switches these two rules off for itself.
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(@prisma/client|\\.prisma/client)(/.*)?$|/db/src/client$',
              message: 'Use withTenant() and the types from @platform/db (DB-005).',
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ImportExpression[source.value=/^.?.prisma.client/]',
          message: 'Use withTenant() and the types from @platform/db (DB-005).',
        },
      ],
    },
  },
  prettier,
);
