import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'angular-integration-interface',
    projectRoot: import.meta.dirname,
    environment: 'jsdom',
    angular: true,
    setupFiles: [`${import.meta.dirname}/src/vitest.setup.ts`],
    include: [
      'src/lib/services/app-config-service.spec.ts',
      'src/lib/services/app-state.service.spec.ts',
      'src/lib/services/configuration.service.spec.ts',
      'src/lib/services/dynamic-translation.service.spec.ts',
      'src/lib/services/icon.service.spec.ts',
      'src/lib/services/image-repository.service.spec.ts',
      'src/lib/services/notification.service.spec.ts',
    ],
  })
)
