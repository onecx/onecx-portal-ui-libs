import { projectFiles } from 'archunit'
import { dependenciesOf } from './dependency-graph'
import { isTestCode, testCode, tsConfig } from './workspace'

/**
 * Test code that published code uses on purpose. FakeTopic and the BroadcastChannel mock are part of the public API of
 * @onecx/accelerator (consumers use them in their tests), removing the re-exports would be a breaking change. The two
 * storybook helper modules exist to wire translations, theme and mocks into the component stories; they live in the
 * published source tree because the stories import them, but they must never be part of a runtime bundle.
 */
const allowedTestCodeDependencies: Record<string, string[]> = {
  'libs/accelerator/src/index.ts': [
    'libs/accelerator/src/lib/topic/mocks/fake-topic.ts',
    'libs/accelerator/src/lib/topic/mocks/broadcast-channel.mock.ts',
  ],
  'libs/angular-accelerator/src/lib/storybook-translate.module.ts': [
    'libs/angular-integration-interface/mocks/index.ts',
  ],
  'libs/angular-accelerator/src/lib/components/interactive-data-view/storybook-config.ts': [
    'libs/angular-integration-interface/mocks/index.ts',
  ],
}

describe('Test code', () => {
  // Specs, stories, harnesses, mocks and the angular-testing library are not meant to end up in the runtime bundles of
  // the published libraries (the mocks/ and testing/ entry points are published separately for the consumers' tests).
  it('should not be used by production code', async () => {
    const rule = projectFiles(tsConfig)
      .inPath(/^libs\//, { except: { inPath: testCode } })
      .should()
      .adhereTo(
        (file) =>
          dependenciesOf(file.path).files.every(
            (target) => !isTestCode(target) || allowedTestCodeDependencies[file.path]?.includes(target)
          ),
        'must not import specs, stories, harnesses, mocks or testing utilities'
      )

    await expect(rule).toPassAsync()
  })
})
