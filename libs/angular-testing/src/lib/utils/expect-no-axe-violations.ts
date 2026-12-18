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

/**
 * Minimal structural shape of an axe-core violation, declared locally on purpose.
 *
 * `axe-core` is only an optional peer dependency: referencing its `Result`/`ElementContext`
 * types here would make the emitted `.d.ts` of `@onecx/angular-testing` import them, and
 * consumers without `axe-core` installed (and without `skipLibCheck`) would get TS2307 even
 * if they never call this helper. The local shape is structurally compatible with axe-core's
 * `Result`, so real violations can be passed/inspected unchanged.
 */
export interface AxeViolation {
  id: string
  help: string
  helpUrl: string
  impact?: 'minor' | 'moderate' | 'serious' | 'critical' | null
  tags?: string[]
  nodes: Array<{
    html: string
    target: unknown[]
  }>
}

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
    readonly violations: AxeViolation[]
  ) {
    super(message)
    this.name = 'AxeViolationsError'
  }
}

function formatViolations(violations: AxeViolation[]): string {
  return violations
    .map((violation) => {
      const nodes = violation.nodes
        .map(
          (node) =>
            `    - ${node.target.map((target) => (typeof target === 'string' ? target : JSON.stringify(target))).join(' ')}\n      ${node.html.replace(/\s+/g, ' ').slice(0, 200)}`
        )
        .join('\n')
      return `[${violation.id}] ${violation.help} (${violation.impact})\n${nodes}`
    })
    .join('\n\n')
}

/**
 * Runs axe-core on the given element and fails if a violation of an enforced rule is found.
 *
 * @remarks
 * **Peer dependency:** `axe-core` is lazily imported, so it only has to be installed for consumers that
 * use this helper: it is declared as an *optional* peer dependency of `@onecx/angular-testing`:
 * `npm install --save-dev axe-core`.
 *
 * **Test environment:** `axe-core` runs on the `@happy-dom/jest-environment`, no per-spec jsdom environment is
 * needed. One workaround is required there: zone.js wraps `MutationObserver` and drops the methods of happy-dom's
 * implementation, which makes axe-core fail on load (`observer.observe is not a function`). The jest `setupFiles`
 * of the project therefore has to set `__Zone_disable_MutationObserver` before zone.js is loaded, see
 * `libs/angular-accelerator/src/test-env-flags.ts`. As a consequence, MutationObserver callbacks run outside
 * NgZone in these tests. Other projects that use this helper on happy-dom need the same `setupFiles` entry.
 * With happy-dom and zone.js, disable MutationObserver patching before zone.js loads by setting
 * `globalThis.__Zone_disable_MutationObserver = true` in a Jest `setupFiles` script. Observer
 * callbacks will then run outside NgZone.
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
  // Lazy load: axe-core is an optional peer dependency, so only consumers that call this helper need it installed.
  let axe: typeof import('axe-core')
  try {
    axe = await import('axe-core')
  } catch {
    throw new Error(
      'Could not load axe-core, which is required by expectNoAxeViolations. Install it as a dev dependency (axe-core).'
    )
  }
  // `element` is structurally a valid axe context (Element, Document or selector string). The cast
  // uses axe's own declared `ElementContext` type via a type-only `import('axe-core')` reference, so it
  // does not depend on which `axe.run` overload TypeScript picks, and no runtime value is imported.
  const results = await axe.run(element as unknown as import('axe-core').ElementContext, {
    runOnly,
    resultTypes: ['violations'],
  })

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
