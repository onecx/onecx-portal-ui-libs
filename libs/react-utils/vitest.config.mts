import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'react-utils',
    projectRoot: import.meta.dirname,
    environment: 'jsdom',
    include: [
      'src/lib/guards/hooks/use-guard-check.test.tsx',
      'src/lib/guards/hooks/use-guard-deactivation.test.tsx',
      'src/lib/guards/hooks/use-guards-gatherer.test.tsx',
      'src/lib/guards/hooks/use-guards.test.tsx',
      'src/lib/guards/hooks/use-wrapped-guards.test.tsx',
      'src/lib/guards/services/guards-gatherer.test.ts',
      'src/lib/guards/services/guards-navigation-controller.test.ts',
    ],
    setupFiles: [`${import.meta.dirname}/src/test-setup.ts`],
  })
)
