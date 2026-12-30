/** @jest-config-loader ts-node */
// Without jest-config-loader, jest cannot load other ts files

/* eslint-disable */
import { createReportsConfig } from '../../jest-config-factory'

export default {
  displayName: 'ngrx-integration-interface',
  preset: '../../jest.preset.js',
  setupFilesAfterEnv: ['<rootDir>/src/test-setup.ts'],
  transform: {
    '^.+\\.(ts|mjs|js|html)$': [
      'jest-preset-angular',
      {
        tsconfig: '<rootDir>/tsconfig.spec.json',
        stringifyContentPathRegex: '\\.(html|svg)$',
      },
    ],
  },
  transformIgnorePatterns: ['node_modules/(?!.*\\.mjs$)'],
  snapshotSerializers: [
    'jest-preset-angular/build/serializers/no-ng-attributes',
    'jest-preset-angular/build/serializers/ng-snapshot',
    'jest-preset-angular/build/serializers/html-comment',
  ],
  ...createReportsConfig('ngrx-integration-interface'),
  testPathIgnorePatterns: [
    '/node_modules/',
    '<rootDir>/src/lib/store-connector/store-connectors/app-config-store-connector-service.spec.ts',
    '<rootDir>/src/lib/store-connector/store-connectors/configuration-store-connector-service.spec.ts',
    '<rootDir>/src/lib/store-connector/store-connectors/current-mfe-store-connector-service.spec.ts',
    '<rootDir>/src/lib/store-connector/store-connectors/current-page-store-connector-service.spec.ts',
    '<rootDir>/src/lib/store-connector/store-connectors/current-theme-store-connector-service.spec.ts',
    '<rootDir>/src/lib/store-connector/store-connectors/current-workspace-store-connector-service.spec.ts',
    '<rootDir>/src/lib/store-connector/store-connectors/navigated-event-store-connector-service.spec.ts',
  ],
}
