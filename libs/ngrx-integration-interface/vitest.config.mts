import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'ngrx-integration-interface',
    projectRoot: import.meta.dirname,
    environment: 'jsdom',
    angular: true,
    strictTemplates: true,
    include: [
      'src/lib/store-connector/store-connectors/app-config-store-connector-service.spec.ts',
      'src/lib/store-connector/store-connectors/configuration-store-connector-service.spec.ts',
      'src/lib/store-connector/store-connectors/current-mfe-store-connector-service.spec.ts',
      'src/lib/store-connector/store-connectors/current-page-store-connector-service.spec.ts',
      'src/lib/store-connector/store-connectors/current-theme-store-connector-service.spec.ts',
      'src/lib/store-connector/store-connectors/current-workspace-store-connector-service.spec.ts',
      'src/lib/store-connector/store-connectors/navigated-event-store-connector-service.spec.ts',
    ],
  })
)
