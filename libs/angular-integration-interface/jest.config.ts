/** @jest-config-loader ts-node */
// Without jest-config-loader, jest cannot load other ts files

/* eslint-disable */
import { createReportsConfig } from '../../jest-config-factory'

export default {
  displayName: 'angular-integration-interface',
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
  ...createReportsConfig('angular-integration-interface'),
  testPathIgnorePatterns: [
    '/node_modules/',
    '<rootDir>/src/lib/services/app-config-service.spec.ts',
    '<rootDir>/src/lib/services/app-state.service.spec.ts',
    '<rootDir>/src/lib/services/configuration.service.spec.ts',
    '<rootDir>/src/lib/services/dynamic-translation.service.spec.ts',
    '<rootDir>/src/lib/services/icon.service.spec.ts',
    '<rootDir>/src/lib/services/image-repository.service.spec.ts',
    '<rootDir>/src/lib/services/notification.service.spec.ts',
  ],
}
