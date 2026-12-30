import { defineConfig, mergeConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

const config = createVitestConfig({
  projectName: 'angular-linter-rules',
  projectRoot: import.meta.dirname,
  environment: 'node',
  sonar: false,
  include: ['src/**/*.spec.ts'],
})

export default defineConfig(mergeConfig(config, { test: { testTimeout: 30000 } }))
