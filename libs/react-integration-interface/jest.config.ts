/** @jest-config-loader ts-node */
// Without jest-config-loader, jest cannot load other ts files

/* eslint-disable */
import { createReportsConfig } from '../../jest-config-factory'

export default {
  displayName: 'react-integration-interface',
  preset: '../../jest.preset.js',
  testEnvironment: 'jsdom',
  transform: {
    '^.+\\.[tj]sx?$': [
      'ts-jest',
      {
        tsconfig: '<rootDir>/tsconfig.spec.json',
      },
    ],
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
  ...createReportsConfig('react-integration-interface'),
  testPathIgnorePatterns: [
    '/node_modules/',
    '<rootDir>/src/lib/contexts/appStateContext.test.tsx',
    '<rootDir>/src/lib/contexts/configurationContext.test.tsx',
    '<rootDir>/src/lib/contexts/imageRepositoryContext.test.tsx',
    '<rootDir>/src/lib/contexts/parametersContext.test.tsx',
    '<rootDir>/src/lib/contexts/portalMessageContext.test.tsx',
    '<rootDir>/src/lib/contexts/remoteComponentsContext.test.tsx',
    '<rootDir>/src/lib/contexts/shellCapability.test.tsx',
  ],
  testMatch: ['<rootDir>/src/lib/**/*.test.ts', '<rootDir>/src/lib/**/*.test.tsx'],
  collectCoverageFrom: [
    '<rootDir>/src/lib/**/*.{ts,tsx,js,jsx}',
    '!<rootDir>/src/lib/**/index.ts',
    '!<rootDir>/src/lib/**/logger.utils.ts',
    '!<rootDir>/src/lib/**/*.test.ts',
    '!<rootDir>/src/lib/**/*.test.tsx',
    '!**/node_modules/**',
  ],
  coveragePathIgnorePatterns: ['/node_modules/', '\.(test)\.(ts|tsx)$', 'index\.ts$', 'logger\.utils\.ts$'],
}
