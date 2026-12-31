import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'angular-utils',
    projectRoot: import.meta.dirname,
    environment: 'jsdom',
    angular: true,
    strictTemplates: true,
    setupFiles: [`${import.meta.dirname}/src/vitest.setup.ts`],
    include: [
      'cdk/src/lib/onecx-fullscreen-overlay-container.spec.ts',
      'cdk/src/lib/onecx-overlay-container.spec.ts',
      'guards/src/services/guards-gatherer.service.spec.ts',
      'guards/src/services/guards-navigation-controller.service.spec.ts',
      'guards/src/utils/activate-guards-wrapper.utils.spec.ts',
      'guards/src/utils/deactivate-guards-wrapper.utils.spec.ts',
      'guards/src/utils/guards-utils.utils.spec.ts',
      'guards/src/utils/wrap-guards.utils.spec.ts',
      'src/lib/components/portal-page/portal-page.component.spec.ts',
      'src/lib/providers/multi-language-identifier.provider.spec.ts',
      'src/lib/providers/translation-path-from-meta.provider.spec.ts',
      'src/lib/services/permission.service.spec.ts',
      'src/lib/services/translation-cache.service.spec.ts',
      'src/lib/services/translation-connection.service.spec.ts',
      'src/lib/utils/caching-translate-loader.utils.spec.ts',
      'src/lib/utils/dynamic-locale-id.utils.spec.ts',
      'src/lib/utils/get-load-remote-entry-options.utils.spec.ts',
      'src/lib/utils/has-permission-checker-factory.spec.ts',
      'src/lib/utils/multi-language-missing-translation-handler.utils.spec.ts',
    ],
  })
)
