import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'angular-testing',
    projectRoot: import.meta.dirname,
    environment: 'happy-dom',
    angular: true,
    strictTemplates: true,
  })
)
