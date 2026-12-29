import type { Page } from 'playwright'
import { DefaultTerminalReporter, getViolations, reportViolations } from 'axe-playwright'
import type { Result } from 'axe-core'
import type { AxeRuleSummary } from './a11y-rule-scope'
import { bestPracticeRules, WCAG_TAGS } from './a11y-rule-scope'

/** The `a11y` story parameter, widened with the `'off'` value the gate treats as an opt-out. */
export interface A11yGateParameters {
  test?: GateMode
  disable?: boolean
}

export interface StoryLabel {
  title: string
  name: string
}

/**
 * What a finding costs. `'off'` is accepted so a story can opt out, but the caller acts on it before
 * scanning and it never reaches {@link runA11yGate} in practice.
 */
export type GateMode = 'error' | 'todo' | 'off'

/**
 * Runs both accessibility scans over one settled story canvas and reports what they found.
 *
 * Two scans because the rules split by tag and a tag selector can only ever pick one side. The WCAG scan
 * selects `wcag2a`/`wcag2aa`; the best-practice scan selects the complement (see a11y-rule-scope.ts). Both
 * run against `#storybook-root`, so a rule is never counted twice.
 *
 * `mode` decides what a finding costs: `'error'` fails the run, `'todo'` only warns. Anything else is a
 * story authoring mistake and fails too — a misspelled mode must not downgrade the gate to a warning.
 */
export async function runA11yGate(page: Page, label: StoryLabel, mode: GateMode): Promise<void> {
  const violations = [
    ...(await getViolations(page, '#storybook-root', { runOnly: { type: 'tag', values: WCAG_TAGS } })),
    ...(await bestPracticeViolations(page)),
  ]
  if (violations.length === 0) {
    return
  }
  await reportViolations(violations, new DefaultTerminalReporter(true, true, false))
  if (mode === 'todo') {
    console.warn(`[a11y] ${violations.length} violation(s) (todo) in "${formatLabel(label)}"`)
    return
  }
  if (mode !== 'error') {
    throw new Error(`Unknown a11y gate mode "${mode}" for story "${formatLabel(label)}"`)
  }
  throw new Error(`${violations.length} a11y violation(s) in gated story "${formatLabel(label)}"`)
}

/**
 * The second scan. Skipped when it would select nothing, because `axe.run` rejects an empty `runOnly` list
 * and a scan that selects no rule is the same silent no-op as a scan of an empty canvas.
 */
async function bestPracticeViolations(page: Page): Promise<Result[]> {
  const ruleIds = await bestPracticeRuleIds(page)
  if (ruleIds.length === 0) {
    return []
  }
  return getViolations(page, '#storybook-root', { runOnly: { type: 'rule', values: ruleIds } })
}

/** Reads the best-practice rule ids from the axe instance the runner injected into the page. */
async function bestPracticeRuleIds(page: Page): Promise<string[]> {
  const enabledRules = await page.evaluate<AxeRuleSummary[]>(() => window.axe.getRules())
  return bestPracticeRules(enabledRules)
}

export function formatLabel(label: StoryLabel): string {
  return `${label.title} > ${label.name}`
}
