// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import globals from 'globals';

/**
 * Shell code must stay design-system agnostic (spec rule 3): it gets its UI through useUI() only.
 * The default and custom adapters reach the shell through the virtual:showdeck/ui module, so
 * packages/app never imports a UI implementation directly.
 */
const restrictedUiImports = {
  paths: [
    {
      name: '@showdeckjs/ui-default',
      message: 'Use useUI() in the shell. The default UI is injected through virtual:showdeck/ui.',
    },
  ],
  patterns: [
    {
      group: [
        '@mui/*',
        'antd',
        'antd/*',
        '@chakra-ui/*',
        '@radix-ui/*',
        'react-bootstrap',
        '@mantine/*',
        '@headlessui/*',
        '@ariakit/*',
        'react-aria-components',
        '@fluentui/*',
        '@showdeckjs/ui-default/*',
      ],
      message: 'packages/app must not import a UI library. Use useUI() instead.',
    },
  ],
};

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.showdeck/**',
      '**/test-results/**',
      '**/playwright-report/**',
      '**/dist-e2e*/**',
      '**/.tmp/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        projectService: {
          allowDefaultProject: ['*.js'],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  {
    files: ['**/*.tsx'],
    plugins: { 'react-hooks': reactHooks, 'jsx-a11y': jsxA11y },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.configs.strict.rules,
    },
  },
  {
    files: ['packages/app/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', restrictedUiImports],
    },
  },
  {
    files: ['**/*.js'],
    ...tseslint.configs.disableTypeChecked,
  },
);
