import axe, { type Result } from 'axe-core'
import { bestPracticeRules, WCAG_TAGS } from './a11y-rule-scope'

// The accessibility gate of the stories. It runs in the browser, as a Storybook `afterEach` of
// vitest.setup.ts. The canvas is rendered by Angular and keeps changing after the story has mounted
// (translations from an async loader, `p-floatlabel`, async pipes), so the gate waits until it has
// settled before axe runs.

/** What a finding costs. `'off'` opts a story out of the scan. */
export type GateMode = 'error' | 'todo' | 'off'

/** The `a11y` story parameter, widened with the `'off'` value the gate treats as an opt-out. */
export interface A11yGateParameters {
  test?: GateMode
  disable?: boolean
}

// The wait is bounded, because it shares the timeout of the story's test with the axe run.
const SETTLE_TIMEOUT_MS = 3_000
const SETTLE_POLL_MS = 250
// How many consecutive unchanged reads count as settled. One read is too thin a signal: a canvas can be
// byte-identical for 250 ms and then change again when the translation loader or an async pipe resolves.
const SETTLE_STABLE_READS = 2

// A canvas does not change while its translations are still under way, so the wait also counts the open
// requests: the Vite server the stories load from can answer slowly.
const openRequests = new Set<symbol>()
const browserFetch = globalThis.fetch.bind(globalThis)
globalThis.fetch = async (...args) => {
  const request = Symbol()
  openRequests.add(request)
  try {
    return await browserFetch(...args)
  } finally {
    openRequests.delete(request)
  }
}

/** To be called before each story, so that a request an earlier story left open does not count. */
export function forgetOpenRequests(): void {
  openRequests.clear()
}

/** The parts of the Storybook story context the gate reads. */
export interface GateStoryContext {
  canvasElement: HTMLElement
  parameters: { a11y?: A11yGateParameters }
  title: string
  name: string
}

export async function a11yGate({ canvasElement, parameters, title, name }: GateStoryContext): Promise<void> {
  const mode: GateMode = parameters.a11y?.test ?? 'error'
  if (parameters.a11y?.disable || mode === 'off') {
    return
  }
  const label = `${title} > ${name}`
  await document.fonts.ready
  if (!(await waitForSettledCanvas(canvasElement, label))) {
    throw new Error(
      `Story canvas of "${label}" is still empty after ${SETTLE_TIMEOUT_MS} ms, so the a11y check would ` +
        'scan nothing. Make the story render its component.'
    )
  }
  const violations = await scan(canvasElement)
  if (violations.length === 0) {
    return
  }
  const summary = `${violations.length} a11y violation(s)`
  const details = violations.map(formatViolation).join('\n')
  if (mode === 'todo') {
    console.warn(`[a11y] ${summary} (todo) in "${label}"\n${details}`)
    return
  }
  if (mode !== 'error') {
    throw new Error(`Unknown a11y gate mode "${mode}" for story "${label}"`)
  }
  throw new Error(`${summary} in gated story "${label}"\n${details}`)
}

/**
 * Waits until the canvas renders, then stops changing with no request open. False when it is still empty
 * at the timeout. Fails when a request is still open then: the scan would read an unfinished story.
 */
async function waitForSettledCanvas(canvasElement: HTMLElement, label: string): Promise<boolean> {
  const deadline = Date.now() + SETTLE_TIMEOUT_MS
  let previous: string | undefined
  let stableReads = 0
  for (;;) {
    const current = canvasElement.innerHTML
    if (current && current === previous && openRequests.size === 0) {
      stableReads += 1
      if (stableReads >= SETTLE_STABLE_READS) {
        return true
      }
    } else {
      stableReads = 0
    }
    previous = current
    if (Date.now() >= deadline) {
      if (openRequests.size > 0) {
        throw new Error(
          `Story "${label}" did not settle, ${openRequests.size} requests open after ${SETTLE_TIMEOUT_MS} ms`
        )
      }
      return Boolean(current)
    }
    await new Promise((resolve) => setTimeout(resolve, SETTLE_POLL_MS))
  }
}

/**
 * The WCAG scan and then the best-practice scan. The rules split by tag and a tag selector can only pick
 * one side (see a11y-rule-scope.ts).
 */
async function scan(canvasElement: HTMLElement): Promise<Result[]> {
  const { violations } = await axe.run(canvasElement, { runOnly: { type: 'tag', values: WCAG_TAGS } })
  // `getRules()` reports `enabled` at run time; the axe typings do not declare it.
  const ruleIds = bestPracticeRules(axe.getRules() as unknown as Parameters<typeof bestPracticeRules>[0])
  if (ruleIds.length === 0) {
    return violations
  }
  const bestPractice = await axe.run(canvasElement, { runOnly: { type: 'rule', values: ruleIds } })
  return [...violations, ...bestPractice.violations]
}

function formatViolation({ id, impact, help, nodes }: Result): string {
  return `  ${id} (${impact}): ${help}\n${nodes.map((node) => `    ${node.target.join(' ')}`).join('\n')}`
}
