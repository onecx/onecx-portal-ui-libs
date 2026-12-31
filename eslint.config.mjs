import nx from '@nx/eslint-plugin'
import jsoncEslintParser from 'jsonc-eslint-parser'
import { createJiti } from 'jiti'

// The OneCX linter rule plugins are loaded from source so the workspace is linted
// with its own rules without having to build the plugins first.
const jiti = createJiti(import.meta.url)
const { plugin: angularLinterRules } = await jiti.import('./libs/angular-linter-rules/src/index.ts')
const { plugin: ngrxLinterRules } = await jiti.import('./libs/ngrx-linter-rules/src/index.ts')

// Spread into the eslint.config.mjs of libs that use NgRx.
export const ngrxLinterRulesConfig = {
  files: ['**/*.ts'],
  plugins: { '@onecx/ngrx-linter-rules': ngrxLinterRules },
  rules: ngrxLinterRules.configs.recommended.rules,
}

export default [
  ...nx.configs['flat/base'],
  {
    files: ['**/*.json'],
    // Override or add rules here
    rules: {},
    languageOptions: {
      parser: jsoncEslintParser,
    },
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: [],
          depConstraints: [
            {
              sourceTag: '*',
              onlyDependOnLibsWithTags: ['*'],
            },
          ],
        },
      ],
    },
  },
  ...nx.configs['flat/typescript'],
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      '@typescript-eslint/no-explicit-any': ['off'],
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
        },
      ],
      '@angular-eslint/prefer-standalone': 'off',
    },
  },
  {
    files: ['**/*.ts'],
    plugins: { '@onecx/angular-linter-rules': angularLinterRules },
    rules: angularLinterRules.configs.recommended.rules,
  },
  ...nx.configs['flat/javascript'],
  {
    files: ['./package.json', './executors.json'],
    rules: {
      '@nx/nx-plugin-checks': 'error',
    },
    languageOptions: {
      parser: jsoncEslintParser,
    },
  },
]
