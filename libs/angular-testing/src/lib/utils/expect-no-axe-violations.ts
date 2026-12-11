import * as axe from 'axe-core'

/**
 * Axe rules that are enforced by {@link expectNoAxeViolations}. Only these rules run, which keeps the
 * unit test gate deterministic. Rules that need real layout or rendering (color-contrast, target-size,
 * scrollable-region-focusable) are not reliable in jsdom/happy-dom and are covered by the Storybook a11y check.
 */
export const ENFORCED_AXE_RULES: readonly string[] = [
  'button-name',
  'aria-allowed-attr',
  'aria-prohibited-attr',
  'label',
  'duplicate-id-aria',
  'aria-input-field-name',
  'aria-dialog-name',
  'heading-order',
  'label-content-name-mismatch',
]

export interface ExpectNoAxeViolationsOptions {
  /**
   * Rule ids that are known to be violated and tracked by a follow-up story. Violations of these rules are
   * ignored; the check fails if an allowed rule no longer produces a violation (stale entry). Keep this list per test and remove an entry as soon as the corresponding fix has landed.
   */
  allow?: string[]
  /** Overrides the set of enforced rules. Defaults to {@link ENFORCED_AXE_RULES}. */
  rules?: string[]
}

export class AxeViolationsError extends Error {
  constructor(
    message: string,
    readonly violations: axe.Result[]
  ) {
    super(message)
    this.name = 'AxeViolationsError'
  }
}

function formatViolations(violations: axe.Result[]): string {
  return violations
    .map((violation) => {
      const nodes = violation.nodes
        .map((node) => `    - ${node.target.join(' ')}\n      ${node.html.replace(/\s+/g, ' ').slice(0, 200)}`)
        .join('\n')
      return `[${violation.id}] ${violation.help} (${violation.impact})\n${nodes}`
    })
    .join('\n\n')
}

/**
 * Runs axe-core on the given element and fails if a violation of an enforced rule is found.
 *
 * Only the rules of {@link ENFORCED_AXE_RULES} run, which keeps the gate deterministic. Rules that need real
 * layout or rendering (color-contrast, target-size, scrollable-region-focusable) are not reliable in
 * jsdom/happy-dom and are covered by the Storybook a11y check instead.
 *
 * @remarks
 * **Peer dependency:** this helper calls `axe-core` directly, so `axe-core` must be installed. It is declared as
 * an *optional* peer dependency of `@onecx/angular-testing`, which means consumers only need it when they use
 * this helper: `npm install --save-dev axe-core`.
 *
 * **Test environment:** `axe-core` runs on the `@happy-dom/jest-environment`, no per-spec jsdom environment is
 * needed. One workaround is required there: zone.js wraps `MutationObserver` and drops the methods of happy-dom's
 * implementation, which makes axe-core fail on load (`observer.observe is not a function`). The jest `setupFiles`
 * of the project therefore has to set `__Zone_disable_MutationObserver` before zone.js is loaded, see
 * `libs/angular-accelerator/src/test-env-flags.ts`. As a consequence, MutationObserver callbacks run outside
 * NgZone in these tests. Other projects that use this helper on happy-dom need the same `setupFiles` entry.
 *
 * @param element element (or fixture native element) to check; it must be attached to the document
 * @param options allow-list of known violations and optional rule override
 *
 * @example
 * await expectNoAxeViolations(fixture.nativeElement)
 * await expectNoAxeViolations(fixture.nativeElement, { allow: ['button-name'] }) // tracked in #1234
 */
export async function expectNoAxeViolations(
  element: Element | Document,
  options: ExpectNoAxeViolationsOptions = {}
): Promise<void> {
  const allow = new Set(options.allow ?? [])
  const rules = options.rules ?? [...ENFORCED_AXE_RULES]
  const runOnly = { type: 'rule' as const, values: Array.from(new Set([...rules, ...allow])) }
  const results = await axe.run(element as axe.ElementContext, { runOnly, resultTypes: ['violations'] })

  const violations = results.violations.filter((violation) => !allow.has(violation.id))
  if (violations.length > 0) {
    throw new AxeViolationsError(
      `Expected no axe violations, but found ${violations.length}:\n\n${formatViolations(violations)}`,
      violations
    )
  }

  // Fail on stale allow-list entries so that a fixed violation removes its entry.
  const violatedIds = new Set(results.violations.map((violation) => violation.id))
  const stale = [...allow].filter((id) => !violatedIds.has(id))
  if (stale.length > 0) {
    throw new AxeViolationsError(
      `The axe allow-list contains rules that no longer produce a violation: ${stale.join(', ')}. Remove them from the allow-list.`,
      []
    )
  }
}
