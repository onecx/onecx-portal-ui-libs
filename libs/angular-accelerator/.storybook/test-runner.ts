import type { Page } from '@playwright/test'
import type { TestContext, TestRunnerConfig } from '@storybook/test-runner'
import { getStoryContext } from '@storybook/test-runner'
import { DefaultTerminalReporter, getViolations, injectAxe, reportViolations } from 'axe-playwright'

interface A11yParameters {
  test?: 'error' | 'todo'
  disable?: boolean
}

// Must stay below the per-story timeout of @storybook/test-runner (15 s by default): `postVisit` runs
// inside the generated per-story test, so a wait that outlives it fails the test with a Playwright
// timeout instead of degrading to "axe runs on whatever is on screen".
const SETTLE_TIMEOUT_MS = 8_000
const SETTLE_POLL_MS = 250

/**
 * Waits until `#storybook-root` renders and then stops changing, before axe runs.
 *
 * The story canvas is rendered by Angular, so it keeps changing after the document has loaded: translated
 * labels arrive from an async loader, `p-floatlabel` moves its label once the input is measured, and
 * async pipes resolve in their own microtasks. `@storybook/test-runner` only awaits `networkidle` and
 * `document.fonts.ready` before the `postVisit` hook, which is not enough — axe then sees half-rendered
 * buttons whose label has not been interpolated yet and reports `button-name` for a button that is
 * perfectly labelled once the story settles. The addon's own a11y panel scans the same canvas in
 * parallel, so the race shows up on a different story on every run.
 *
 * The first comparison is only accepted against a non-empty canvas: an empty `#storybook-root` would
 * otherwise match the initial value immediately and axe would scan nothing, turning a broken story into
 * a silent pass. A story that never settles (a polling signal, a self-rescheduling pipe) exhausts the
 * timeout instead of failing the test, and axe still reports whatever it sees.
 */
async function waitForSettledCanvas(page: Page): Promise<void> {
  const readCanvas = () => page.evaluate(() => document.querySelector('#storybook-root')?.innerHTML ?? '')
  const deadline = Date.now() + SETTLE_TIMEOUT_MS
  let previous = ''
  for (;;) {
    const current = await readCanvas()
    // Empty canvas: keep waiting for the story to render, unless the deadline is reached.
    if (current && current === previous) {
      return
    }
    previous = current
    if (Date.now() >= deadline) {
      return
    }
    await new Promise((resolve) => setTimeout(resolve, SETTLE_POLL_MS))
  }
}

const config: TestRunnerConfig = {
  async preVisit(page) {
    await injectAxe(page)
  },
  async postVisit(page, context: TestContext) {
    const storyContext = await getStoryContext(page, context)
    const a11y = storyContext.parameters?.['a11y'] as A11yParameters | undefined
    // The default lives in preview.ts, not here: the a11y addon always resolves `a11y.test`, so an
    // unset story already carries the addon's global value by the time it reaches this hook.
    // The fallback only covers a preview that drops the addon's global parameters altogether.
    const mode: string = a11y?.test ?? 'error'
    if (a11y?.disable || mode === 'off') {
      return
    }
    await waitForSettledCanvas(page)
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
