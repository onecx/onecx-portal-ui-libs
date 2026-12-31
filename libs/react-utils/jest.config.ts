/** @jest-config-loader ts-node */
// Without jest-config-loader, jest cannot load other ts files

/* eslint-disable */
import { createReportsConfig } from '../../jest-config-factory'

export default {
  displayName: 'react-utils',
  preset: '../../jest.preset.js',
  testEnvironment: 'jsdom',
  setupFiles: ['<rootDir>/src/test-setup.ts'],
  transform: {
    '^.+\\.[tj]sx?$': [
      'ts-jest',
      {
        tsconfig: '<rootDir>/tsconfig.spec.json',
      },
    ],
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
  ...createReportsConfig('react-utils'),
  testPathIgnorePatterns: [
    '/node_modules/',
    '<rootDir>/src/lib/guards/hooks/use-guard-check.test.tsx',
    '<rootDir>/src/lib/guards/hooks/use-guard-deactivation.test.tsx',
    '<rootDir>/src/lib/guards/hooks/use-guards-gatherer.test.tsx',
    '<rootDir>/src/lib/guards/hooks/use-guards.test.tsx',
    '<rootDir>/src/lib/guards/hooks/use-wrapped-guards.test.tsx',
    '<rootDir>/src/lib/guards/services/guards-gatherer.test.ts',
    '<rootDir>/src/lib/guards/services/guards-navigation-controller.test.ts',
    '<rootDir>/src/lib/guards/utils/activate-guards-wrapper.utils.test.ts',
    '<rootDir>/src/lib/guards/utils/deactivate-guards-wrapper.utils.test.ts',
    '<rootDir>/src/lib/guards/utils/guard-handles.utils.test.ts',
    '<rootDir>/src/lib/guards/utils/guards-utils.utils.test.ts',
    '<rootDir>/src/lib/guards/utils/wrap-guards.utils.test.ts',
    '<rootDir>/src/lib/styling/primeReact/contexts/app/index.test.tsx',
    '<rootDir>/src/lib/styling/primeReact/contexts/remotes/index.test.tsx',
    '<rootDir>/src/lib/styling/primeReact/dynamicScoping/functions/appendIntermediateStyleData.test.ts',
    '<rootDir>/src/lib/styling/primeReact/dynamicScoping/functions/findElementWithStyleDataOrIntermediateStyleData.test.ts',
    '<rootDir>/src/lib/styling/primeReact/dynamicScoping/functions/getStyleDataOrIntermediateStyleData.test.ts',
    '<rootDir>/src/lib/styling/primeReact/dynamicScoping/functions/onecx-trigger-element.test.ts',
    '<rootDir>/src/lib/styling/primeReact/scopingFunctionality/index.test.ts',
    '<rootDir>/src/lib/styling/primeReact/theme/StyleRegistry.test.tsx',
    '<rootDir>/src/lib/styling/primeReact/theme/applyThemeVariables.test.ts',
    '<rootDir>/src/lib/styling/primeReact/theme/scopedStyleContainer.test.ts',
    '<rootDir>/src/lib/utils/composeProviders.test.ts',
    '<rootDir>/src/lib/utils/portalPage.test.tsx',
    '<rootDir>/src/lib/utils/styleAttributes.test.ts',
    '<rootDir>/src/lib/utils/translationBridge.test.tsx',
    '<rootDir>/src/lib/utils/translationResources.test.ts',
    '<rootDir>/src/lib/utils/withAppGlobals.test.tsx',
  ],
  testMatch: [
    '<rootDir>/src/lib/**/*.spec.ts',
    '<rootDir>/src/lib/**/*.spec.tsx',
    '<rootDir>/src/lib/**/*.test.ts',
    '<rootDir>/src/lib/**/*.test.tsx',
  ],
  collectCoverageFrom: [
    '<rootDir>/src/lib/**/*.{ts,tsx,js,jsx}',
    '!<rootDir>/src/lib/**/index.ts',
    '!<rootDir>/src/lib/**/logger.utils.ts',
    '!<rootDir>/src/lib/**/*.spec.ts',
    '!<rootDir>/src/lib/**/*.spec.tsx',
    '!<rootDir>/src/lib/**/*.test.ts',
    '!<rootDir>/src/lib/**/*.test.tsx',
    '!**/node_modules/**',
  ],
  coveragePathIgnorePatterns: ['/node_modules/', '\.(spec|test)\.(ts|tsx)$', 'index\.ts$', 'logger\.utils\.ts$'],
}
