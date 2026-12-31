import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'angular-accelerator',
    projectRoot: import.meta.dirname,
    environment: 'happy-dom',
    angular: true,
    setupFiles: [`${import.meta.dirname}/src/vitest.setup.ts`],
  })
)
