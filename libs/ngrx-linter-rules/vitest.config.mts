import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'ngrx-linter-rules',
    projectRoot: import.meta.dirname,
    environment: 'node',
    sonar: false,
    include: ['src/**/*.spec.ts'],
  })
)
