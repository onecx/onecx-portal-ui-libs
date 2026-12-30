import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'angular-integration-interface',
    projectRoot: import.meta.dirname,
    environment: 'jsdom',
    angular: true,
    setupFiles: [`${import.meta.dirname}/src/vitest.setup.ts`],
  })
)
