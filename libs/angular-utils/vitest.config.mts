import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'angular-utils',
    projectRoot: import.meta.dirname,
    environment: 'jsdom',
    angular: true,
    strictTemplates: true,
    include: [
      'cdk/src/lib/onecx-fullscreen-overlay-container.spec.ts',
      'cdk/src/lib/onecx-overlay-container.spec.ts',
      'guards/src/services/guards-gatherer.service.spec.ts',
      'guards/src/services/guards-navigation-controller.service.spec.ts',
      'guards/src/utils/activate-guards-wrapper.utils.spec.ts',
      'src/lib/providers/translation-path-from-meta.provider.spec.ts',
    ],
  })
)
