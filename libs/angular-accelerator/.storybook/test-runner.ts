import type { TestContext, TestRunnerConfig } from '@storybook/test-runner'
import { getStoryContext } from '@storybook/test-runner'
import { DefaultTerminalReporter, getViolations, injectAxe, reportViolations } from 'axe-playwright'

interface A11yParameters {
  test?: 'error' | 'todo'
  disable?: boolean
}

const config: TestRunnerConfig = {
  async preVisit(page) {
    await injectAxe(page)
  },
  async postVisit(page, context: TestContext) {
    const storyContext = await getStoryContext(page, context)
    const a11y = storyContext.parameters?.['a11y'] as A11yParameters | undefined
    const mode: string = a11y?.test ?? 'off'
    if (a11y?.disable || mode === 'off') {
      return
    }
    // Story canvas violations only: document-level best-practice rules (landmark-one-main, region,
    // page-has-heading-one) describe the whole iframe page and are not the story component's responsibility.
    const violations = await getViolations(page, '#storybook-root', {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa'],
      },
    })
    if (violations.length === 0) {
      return
    }
    const label = `${storyContext.title} > ${storyContext.name}`
    if (mode === 'error') {
      await reportViolations(violations, new DefaultTerminalReporter(true, true, false))
      throw new Error(`${violations.length} a11y violation(s) in gated story "${label}"`)
    }
    // mode === 'todo': report without failing
    console.warn(`[a11y] ${violations.length} violation(s) (todo) in "${label}"`)
  },
}

export default config
