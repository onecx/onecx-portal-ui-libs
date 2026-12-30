import { defineConfig } from 'vitest/config'
import { createVitestConfig } from '../../vitest-config-factory'

export default defineConfig(
  createVitestConfig({
    projectName: 'accelerator',
    projectRoot: import.meta.dirname,
    environment: 'node',
    include: [
      'src/lib/declarations.spec.ts',
      'src/lib/topic/message.spec.ts',
      'src/lib/topic/mocks/fake-topic.spec.ts',
      'src/lib/topic/syncable-topic.spec.ts',
      'src/lib/topic/topic-publisher.spec.ts',
      'src/lib/topic/topic.spec.ts',
      'src/lib/utils/create-logger.utils.spec.ts',
    ],
  })
)
