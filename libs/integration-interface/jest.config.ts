/** @jest-config-loader ts-node */
// Without jest-config-loader, jest cannot load other ts files

/* eslint-disable */
import { createReportsConfig } from '../../jest-config-factory'

export default {
  displayName: 'integration-interface',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  ...createReportsConfig('integration-interface'),
  testPathIgnorePatterns: [
    '/node_modules/',
    '<rootDir>/src/lib/gatherers/ai-agent/v1/ai-agent.gatherer.spec.ts',
    '<rootDir>/src/lib/services/ai-agent.service.spec.ts',
    '<rootDir>/src/lib/services/ai-completion.service.spec.ts',
    '<rootDir>/src/lib/services/dynamic-translation.service.spec.ts',
    '<rootDir>/src/lib/services/icon.service.spec.ts',
    '<rootDir>/src/lib/services/image-repository.service.spec.ts',
    '<rootDir>/src/lib/services/notification.service.spec.ts',
  ],
}
