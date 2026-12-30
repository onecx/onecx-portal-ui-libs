import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'integration-interface',
    projectRoot: import.meta.dirname,
    environment: 'node',
    include: [
      'src/lib/gatherers/ai-agent/v1/ai-agent.gatherer.spec.ts',
      'src/lib/services/ai-agent.service.spec.ts',
      'src/lib/services/ai-completion.service.spec.ts',
      'src/lib/services/dynamic-translation.service.spec.ts',
      'src/lib/services/icon.service.spec.ts',
      'src/lib/services/image-repository.service.spec.ts',
      'src/lib/services/notification.service.spec.ts',
    ],
  })
)
