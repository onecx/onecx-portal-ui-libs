import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'react-integration-interface',
    projectRoot: import.meta.dirname,
    environment: 'jsdom',
    include: ['src/lib/**/*.test.{ts,tsx}'],
  })
)
