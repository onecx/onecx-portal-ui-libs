/** @jest-config-loader ts-node */
// Without jest-config-loader, jest cannot load other ts files

/* eslint-disable */
import { createReportsConfig } from '../../jest-config-factory'

export default {
  displayName: 'accelerator',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  ...createReportsConfig('accelerator'),
  testPathIgnorePatterns: [
    '/node_modules/',
    '<rootDir>/src/lib/declarations.spec.ts',
    '<rootDir>/src/lib/topic/message.spec.ts',
    '<rootDir>/src/lib/topic/mocks/fake-topic.spec.ts',
    '<rootDir>/src/lib/topic/syncable-topic.spec.ts',
    '<rootDir>/src/lib/topic/topic-publisher.spec.ts',
    '<rootDir>/src/lib/topic/topic.spec.ts',
    '<rootDir>/src/lib/utils/create-logger.utils.spec.ts',
    '<rootDir>/src/lib/utils/date.utils.spec.ts',
    '<rootDir>/src/lib/utils/ensure-property.utils.spec.ts',
    '<rootDir>/src/lib/utils/gatherer.spec.ts',
    '<rootDir>/src/lib/utils/get-normalized-browser-locales.utils.spec.ts',
    '<rootDir>/src/lib/utils/is-test.utils.spec.ts',
    '<rootDir>/src/lib/utils/normalize-locales.utils.spec.ts',
    '<rootDir>/src/lib/utils/path.utils.node.spec.ts',
  ],
}
