import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'react-remote-components',
    projectRoot: import.meta.dirname,
    environment: 'jsdom',
    include: ['src/lib/**/*.{spec,test}.{ts,tsx}'],
  })
)
