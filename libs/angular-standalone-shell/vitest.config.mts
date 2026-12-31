import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'angular-standalone-shell',
    projectRoot: import.meta.dirname,
    environment: 'jsdom',
    angular: true,
    strictTemplates: true,
    sonar: false,
    include: ['src/**/*.spec.ts'],
  })
)
