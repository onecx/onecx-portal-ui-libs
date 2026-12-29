import type { Page } from '@playwright/test'
import type { TestContext, TestRunnerConfig } from '@storybook/test-runner'
import { getStoryContext } from '@storybook/test-runner'
import { DefaultTerminalReporter, getViolations, injectAxe, reportViolations } from 'axe-playwright'

interface A11yParameters {
  test?: 'error' | 'todo'
  disable?: boolean
}

// `postVisit` runs inside the generated per-story test, so the wait and the axe run that follows it share
// that test's timeout (15 s by default; `project.json` and the CI workflow pass no `--testTimeout`).
// Measured over the 159 stories of `angular-accelerator`: the wait ends 296 ms at the very latest and the
// axe run costs at most 587 ms. This bound is an order of magnitude above anything the suite produces and
// still leaves most of the budget to axe on a slow runner — it only has to catch the pathological case.
const SETTLE_TIMEOUT_MS = 3_000
const SETTLE_POLL_MS = 250
// How many consecutive unchanged reads count as settled. One read is too thin a signal: a canvas can be
// byte-identical for 250 ms and then change again when the translation loader or an async pipe resolves.
const SETTLE_STABLE_READS = 2

/**
 * Waits until `#storybook-root` renders and then stops changing, before axe runs.
 *
 * The story canvas is rendered by Angular, so it keeps changing after the document has loaded: translated
 * labels arrive from an async loader, `p-floatlabel` moves its label once the input is measured, and
 * async pipes resolve in their own microtasks. `@storybook/test-runner` only awaits `networkidle` and
 * `document.fonts.ready` before the `postVisit` hook, which is not enough — axe then sees half-rendered
 * buttons whose label has not been interpolated yet and reports `button-name` for a button that is
 * perfectly labelled once the story settles.
 *
 * This is the *only* accessibility scan of an automated run: `initialGlobals.a11y.manual = true` in
 * preview.ts switches off the addon's own `afterEach` scan, which runs during render and cannot be
 * waited on, so the race it loses used to fail the run on a different story on every attempt.
 *
 * Returns false when the canvas is still empty after the timeout. A story that renders nothing has no
 * a11y surface for axe to check, and scanning an empty subtree reports zero violations — so letting it
 * pass would hide a broken story behind a green gate.
 */
async function waitForSettledCanvas(page: Page): Promise<boolean> {
  const readCanvas = () => page.evaluate(() => document.querySelector('#storybook-root')?.innerHTML ?? '')
  const deadline = Date.now() + SETTLE_TIMEOUT_MS
  let previous: string | undefined
  let stableReads = 0
  for (;;) {
    const current = await readCanvas()
    if (current && current === previous) {
      stableReads += 1
      if (stableReads >= SETTLE_STABLE_READS) {
        return true
      }
    } else {
      stableReads = 0
    }
    previous = current
    if (Date.now() >= deadline) {
      return Boolean(current)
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
    if (!(await waitForSettledCanvas(page))) {
      throw new Error(
        `Story canvas of "${storyContext.title} > ${storyContext.name}" is still empty after ` +
          `${SETTLE_TIMEOUT_MS} ms, so the a11y check would scan nothing. Make the story render its component.`
      )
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
