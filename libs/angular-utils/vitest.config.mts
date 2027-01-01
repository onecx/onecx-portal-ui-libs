import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'angular-utils',
    projectRoot: import.meta.dirname,
    environment: 'jsdom',
    angular: true,
    strictTemplates: true,
    setupFiles: [`${import.meta.dirname}/src/vitest.setup.ts`],
    include: [
      'src/lib/**/*.spec.ts',
      'guards/**/*.spec.ts',
      'cdk/**/*.spec.ts',
      'style/**/*.spec.ts',
      'theme/**/*.spec.ts',
    ],
  })
)
