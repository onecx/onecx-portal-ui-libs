import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'react-auth',
    projectRoot: import.meta.dirname,
    environment: 'jsdom',
  })
)
