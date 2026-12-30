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
      'src/lib/utils/date.utils.spec.ts',
      'src/lib/utils/ensure-property.utils.spec.ts',
      'src/lib/utils/gatherer.spec.ts',
      'src/lib/utils/get-normalized-browser-locales.utils.spec.ts',
      'src/lib/utils/is-test.utils.spec.ts',
      'src/lib/utils/normalize-locales.utils.spec.ts',
      'src/lib/utils/path.utils.node.spec.ts',
    ],
  })
)
