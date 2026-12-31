import { dirname } from 'path'
import { fileURLToPath } from 'url'
import baseConfig from '../../eslint.config.mjs'
import nx from '@nx/eslint-plugin'
import jsoncEslintParser from 'jsonc-eslint-parser'

export default [
  ...baseConfig,
  ...nx.configs['flat/angular'],
  {
    files: ['**/*.ts'],
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: 'ocx',
          style: 'camelCase',
        },
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'ocx',
          style: 'kebab-case',
        },
      ],
      'no-restricted-syntax': [
        'off',
        {
          selector:
            'CallExpression[callee.object.name="console"][callee.property.name=/^(debug|info|time|timeEnd|trace)$/]',
        },
      ],
      '@angular-eslint/prefer-standalone': 'off',
    },
  },
  ...nx.configs['flat/angular-template'],
  {
    files: ['**/*.json'],
    rules: {
      '@nx/dependency-checks': [
        'error',
        {
          ignoredFiles: [
            'libs/angular-accelerator/**/storybook-config.ts',
            'libs/angular-accelerator/src/lib/directives/loading-indicator.a11y.spec-setup.ts',
          ],
        },
      ],
    },
    languageOptions: {
      parser: jsoncEslintParser,
    },
  },
  {
    // Angular 22 bump (issue #707): the flat-config migration (migrations.json
    // "convert-to-flat-config") activates @angular-eslint recommended + accessibility
    // presets the legacy .eslintrc.json did not apply. Per that migration's contract to
    // "keep the workspace lint-passing, disabling rules whose preset defaults changed",
    // disable the preset-default rules that conflict with this issue's criteria and the
    // pre-existing templates: prefer-on-push flags the ChangeDetectionStrategy.Eager
    // annotations the Angular 22 change-detection-eager schematic added (criterion #2
    // requires them); no-autofocus stays off.
    // The remaining 4 accessibility template rules (interactive-supports-focus, elements-content,
    // click-events-have-key-events, alt-text) run as warnings so they surface in CI without failing
    // on pre-existing templates (issue onecx/internal-tasks#1092).
    files: ['**/*.ts', '**/*.html'],
    rules: {
      '@angular-eslint/prefer-on-push-component-change-detection': 'off',
      '@angular-eslint/template/no-autofocus': 'off',
    },
  },
  {
    // The template plugin is only registered for html files, so rules from it must be configured here.
    files: ['**/*.html'],
    rules: {
      '@angular-eslint/template/interactive-supports-focus': 'warn',
      '@angular-eslint/template/elements-content': 'warn',
      '@angular-eslint/template/click-events-have-key-events': 'warn',
      '@angular-eslint/template/alt-text': 'warn',
    },
  },
]
