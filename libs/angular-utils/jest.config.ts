/** @jest-config-loader ts-node */
// Without jest-config-loader, jest cannot load other ts files

/* eslint-disable */
import { createReportsConfig } from '../../jest-config-factory'

export default {
  ...createReportsConfig('angular-utils'),
  testPathIgnorePatterns: [
    '/node_modules/',
    '<rootDir>/cdk/src/lib/onecx-fullscreen-overlay-container.spec.ts',
    '<rootDir>/cdk/src/lib/onecx-overlay-container.spec.ts',
    '<rootDir>/guards/src/services/guards-gatherer.service.spec.ts',
    '<rootDir>/guards/src/services/guards-navigation-controller.service.spec.ts',
    '<rootDir>/guards/src/utils/activate-guards-wrapper.utils.spec.ts',
    '<rootDir>/guards/src/utils/deactivate-guards-wrapper.utils.spec.ts',
    '<rootDir>/guards/src/utils/guards-utils.utils.spec.ts',
    '<rootDir>/guards/src/utils/wrap-guards.utils.spec.ts',
    '<rootDir>/src/lib/components/portal-page/portal-page.component.spec.ts',
    '<rootDir>/src/lib/providers/multi-language-identifier.provider.spec.ts',
    '<rootDir>/src/lib/providers/translation-path-from-meta.provider.spec.ts',
    '<rootDir>/src/lib/services/permission.service.spec.ts',
    '<rootDir>/src/lib/services/translation-cache.service.spec.ts',
    '<rootDir>/src/lib/services/translation-connection.service.spec.ts',
    '<rootDir>/src/lib/utils/caching-translate-loader.utils.spec.ts',
    '<rootDir>/src/lib/utils/dynamic-locale-id.utils.spec.ts',
    '<rootDir>/src/lib/utils/get-load-remote-entry-options.utils.spec.ts',
    '<rootDir>/src/lib/utils/has-permission-checker-factory.spec.ts',
    '<rootDir>/src/lib/utils/multi-language-missing-translation-handler.utils.spec.ts',
  ],
  displayName: 'angular-utils',
  preset: '../../jest.preset.js',
  testMatch: [
    '<rootDir>/src/lib/**/*.spec.ts',
    '<rootDir>/guards/**/*.spec.ts',
    '<rootDir>/cdk/**/*.spec.ts',
    '<rootDir>/theme/optimus/src/preset/**/*.spec.ts',
    '<rootDir>/theme/optimus/src/utils/**/*.spec.ts',
    '<rootDir>/theme/optimus/src/services/theme-config.service.spec.ts',
    '<rootDir>/theme/optimus/src/services/theme-config.service.contrast-guard.spec.ts',
  ],
  setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
  moduleNameMapper: {
    '^@openng/optimus-ui-themes/aura$': '<rootDir>/../../node_modules/@openng/optimus-ui-themes/dist/aura/index.mjs',
    '^@openng/optimus-ui-themes$': '<rootDir>/../../node_modules/@openng/optimus-ui-themes/dist/index.mjs',
  },
  transform: {
    '^.+\\.(mjs|js|html)$': [
      'jest-preset-angular',
      {
        tsconfig: '<rootDir>/tsconfig.spec.json',
        stringifyContentPathRegex: '\\.(html|svg)$',
      },
    ],
    '^.+\\.tsx?$': [
      'jest-preset-angular',
      {
        tsconfig: '<rootDir>/tsconfig.spec.json',
        stringifyContentPathRegex: '\\.(html|svg)$',
        diagnostics: {
          ignoreCodes: [1343],
        },
        astTransformers: {
          before: [
            {
              path: 'ts-jest-mock-import-meta',
              options: { metaObjectReplacement: { url: 'https://www.url.com' } },
            },
          ],
        },
      },
    ],
  },
  transformIgnorePatterns: ['node_modules/(?!.*\\.mjs$)'],
  snapshotSerializers: [
    'jest-preset-angular/build/serializers/no-ng-attributes',
    'jest-preset-angular/build/serializers/ng-snapshot',
    'jest-preset-angular/build/serializers/html-comment',
  ],
}
