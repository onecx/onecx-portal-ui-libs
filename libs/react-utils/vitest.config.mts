import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'react-utils',
    projectRoot: import.meta.dirname,
    environment: 'jsdom',
    include: ['src/lib/**/*.{spec,test}.{ts,tsx}'],
    setupFiles: [`${import.meta.dirname}/src/test-setup.ts`],
  })
)
