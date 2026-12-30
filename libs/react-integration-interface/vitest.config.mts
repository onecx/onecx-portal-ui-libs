import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'react-integration-interface',
    projectRoot: import.meta.dirname,
    environment: 'jsdom',
    include: [
      'src/lib/contexts/appStateContext.test.tsx',
      'src/lib/contexts/configurationContext.test.tsx',
      'src/lib/contexts/imageRepositoryContext.test.tsx',
      'src/lib/contexts/parametersContext.test.tsx',
      'src/lib/contexts/portalMessageContext.test.tsx',
      'src/lib/contexts/remoteComponentsContext.test.tsx',
      'src/lib/contexts/shellCapability.test.tsx',
    ],
  })
)
