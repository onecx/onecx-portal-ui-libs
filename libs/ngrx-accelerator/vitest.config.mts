import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'ngrx-accelerator',
    projectRoot: import.meta.dirname,
    environment: 'jsdom',
    angular: true,
    strictTemplates: true,
  })
)
