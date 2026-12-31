/**
 * Which axe-core rules the Storybook accessibility gate runs, and which it deliberately leaves to a human.
 *
 * The WCAG scan in a11y-browser-gate.ts selects rules by tag (`wcag2a`/`wcag2aa`), so every rule axe enables by
 * default without one of those tags falls outside it: measured over axe 4.13 as shipped with this
 * workspace, 89 of its 105 rules are enabled and 29 of those carry no WCAG tag. Nothing else checked
 * them, so a story could regress on them and CI would stay green. `bestPracticeRules` closes that hole.
 *
 * The split is by who owns the finding, not by severity. A story renders one component into an iframe,
 * so a rule about the page around it can never be satisfied by the component and does not belong in a
 * per-story gate at all. Those rules are listed explicitly in `PAGE_LEVEL_RULES`: excluding them by tag
 * would be shorter, but it would also silence the best-practice rules the component *is* responsible
 * for, and a future axe release could tag one of those.
 */

/**
 * axe-core rules that describe the page around the story rather than the story component.
 *
 * A Storybook story renders a single component into an iframe whose body is the page. `region`,
 * `landmark-one-main` and the other landmark rules ask whether the document has one `<main>` inside one
 * set of landmarks, and `page-has-heading-one`, `skip-link`, `frame-tested` and `meta-viewport-large` ask
 * the same document-level questions. No component can answer them, so they are skipped rather than
 * violated. They stay visible in the addon's a11y panel, where the whole document is on screen.
 */
export const PAGE_LEVEL_RULES: readonly string[] = [
  'frame-tested',
  'landmark-banner-is-top-level',
  'landmark-contentinfo-is-top-level',
  'landmark-main-is-top-level',
  'landmark-no-duplicate-banner',
  'landmark-no-duplicate-contentinfo',
  'landmark-no-duplicate-main',
  'landmark-one-main',
  'landmark-unique',
  'meta-viewport-large',
  'page-has-heading-one',
  'region',
  'skip-link',
]

/**
 * The tags the WCAG scan selects. Shared with a11y-browser-gate.ts on purpose: the best-practice selection is the
 * complement of this list, so the two scans divide the rule set exactly only while they read one copy.
 */
export const WCAG_TAGS = ['wcag2a', 'wcag2aa']

/**
 * The rule ids the best-practice gate runs: every rule axe enables by default, minus the WCAG rules the
 * tag-based gate already covers and minus {@link PAGE_LEVEL_RULES}.
 *
 * Resolved from `axe.getRules()` in the browser instead of being a checked-in list, because axe decides
 * what is enabled: it drops rules tagged `experimental` or `deprecated` itself, and a new axe version can
 * change both the set and the tags. A hardcoded list would silently drift and start either re-running
 * rules the WCAG gate owns or skipping new best-practice rules.
 *
 * @param enabledRules the rules `axe.getRules()` reports, as returned inside the browser
 * @returns the rule ids to select with `runOnly: { type: 'rule', values: ... }`
 */
export function bestPracticeRules(enabledRules: AxeRuleSummary[]): string[] {
  return enabledRules
    .filter((rule) => rule.enabled)
    .filter((rule) => !rule.tags.some((tag) => WCAG_TAGS.includes(tag)))
    .filter((rule) => !PAGE_LEVEL_RULES.includes(rule.ruleId))
    .map((rule) => rule.ruleId)
    .sort()
}

/**
 * The subset of an `axe.getRules()` entry that {@link bestPracticeRules} reads.
 *
 * `ruleId` and not `id`: the summary axe publishes for tooling spells the identifier `ruleId`, while the
 * internal rule objects it runs spell it `id`. Reading `id` yields `undefined` for every rule, which the
 * filter then keeps and `axe.run` rejects with "unknown rule `undefined` in options.runOnly".
 */
export interface AxeRuleSummary {
  ruleId: string
  enabled: boolean
  tags: string[]
}
