/** @jest-config-loader ts-node */
// Without jest-config-loader, jest cannot load other ts files

/* eslint-disable */
import { createReportsConfig } from '../../jest-config-factory'

export default {
  displayName: 'angular-accelerator',
  preset: '../../jest.preset.js',
  setupFiles: ['<rootDir>/src/test-env-flags.ts'],
  setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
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
  transformIgnorePatterns: ['node_modules/(?!.*\\.mjs$|d3-(.*))'],
  moduleNameMapper: {
    '@openng/optimus-ui-themes': '<rootDir>/../../node_modules/@openng/optimus-ui-themes/dist/index.mjs',
  },
  snapshotSerializers: [
    'jest-preset-angular/build/serializers/no-ng-attributes',
    'jest-preset-angular/build/serializers/ng-snapshot',
    'jest-preset-angular/build/serializers/html-comment',
  ],
  testEnvironment: '@happy-dom/jest-environment',
  ...createReportsConfig('angular-accelerator'),
  testPathIgnorePatterns: [
    '/node_modules/',
    '<rootDir>/src/lib/components/column-group-selection/column-group-selection.component.spec.ts',
    '<rootDir>/src/lib/components/consent/consent.component.spec.ts',
    '<rootDir>/src/lib/components/content-container/content-container.component.spec.ts',
    '<rootDir>/src/lib/components/content/content.component.spec.ts',
    '<rootDir>/src/lib/components/custom-group-column-selector/custom-group-column-selector.component.spec.ts',
    '<rootDir>/src/lib/components/data-layout-selection/data-layout-selection.component.spec.ts',
    '<rootDir>/src/lib/components/data-list-grid-sorting/data-list-grid-sorting.component.spec.ts',
    '<rootDir>/src/lib/components/data-list-grid/data-list-grid.component.spec.ts',
    '<rootDir>/src/lib/components/data-sort-base/data-sort-base.spec.ts',
    '<rootDir>/src/lib/components/data-table/data-table.component.spec.ts',
    '<rootDir>/src/lib/components/data-view/data-view.component.spec.ts',
    '<rootDir>/src/lib/components/diagram/diagram.component.spec.ts',
    '<rootDir>/src/lib/components/dialog/dialog-content/dialog-content.component.spec.ts',
    '<rootDir>/src/lib/components/dialog/dialog-footer/dialog-footer.component.spec.ts',
    '<rootDir>/src/lib/components/dialog/dialog-inline/dialog-inline.component.spec.ts',
    '<rootDir>/src/lib/components/dialog/dialog-message-content/dialog-message-content.component.spec.ts',
    '<rootDir>/src/lib/components/filter-view/add-filter-dialog/add-filter-dialog.component.integration.spec.ts',
    '<rootDir>/src/lib/components/filter-view/add-filter-dialog/add-filter-dialog.component.spec.ts',
    '<rootDir>/src/lib/components/filter-view/filter-view.component.spec.ts',
    '<rootDir>/src/lib/components/group-by-count-diagram/group-by-count-diagram.component.spec.ts',
    '<rootDir>/src/lib/components/interactive-data-view/interactive-data-view.component.spec.ts',
    '<rootDir>/src/lib/components/lifecycle/lifecycle.component.spec.ts',
    '<rootDir>/src/lib/components/page-header/page-header.component.spec.ts',
    '<rootDir>/src/lib/components/search-header/search-header.component.spec.ts',
    '<rootDir>/src/lib/directives/advanced.directive.spec.ts',
    '<rootDir>/src/lib/directives/basic.directive.spec.ts',
    '<rootDir>/src/lib/directives/if-permission.directive.spec.ts',
    '<rootDir>/src/lib/directives/loading-indicator.a11y.spec.ts',
    '<rootDir>/src/lib/directives/loading-indicator.directive.spec.ts',
    '<rootDir>/src/lib/directives/loading-indicator.mode-switching.spec.ts',
    '<rootDir>/src/lib/directives/loading-indicator.page.spec.ts',
    '<rootDir>/src/lib/directives/src.directive.spec.ts',
    '<rootDir>/src/lib/directives/template.directive.spec.ts',
    '<rootDir>/src/lib/directives/tooltip.directive.spec.ts',
    '<rootDir>/src/lib/functions/at-least-one-field-filled-validator.spec.ts',
    '<rootDir>/src/lib/functions/flatten-object.spec.ts',
    '<rootDir>/src/lib/services/export-data-service.spec.ts',
    '<rootDir>/src/lib/services/export-data.service.csv-quotes.spec.ts',
    '<rootDir>/src/lib/services/portal-dialog.service.spec.ts',
    '<rootDir>/src/lib/services/results-announcement.service.spec.ts',
  ],
}
