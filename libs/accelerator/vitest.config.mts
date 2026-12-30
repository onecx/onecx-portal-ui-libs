import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'accelerator',
    projectRoot: import.meta.dirname,
    environment: 'node',
  })
)
