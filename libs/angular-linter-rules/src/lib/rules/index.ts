import { noFocusedOrSkippedTests } from './no-focused-or-skipped-tests.rule'
import { noLogicInTests } from './no-logic-in-tests.rule'
import { noNonPublicAccessInTests } from './no-non-public-access-in-tests.rule'
import { noSubscribeAssignment } from './no-subscribe-assignment.rule'
import { noTranslateInstant } from './no-translate-instant.rule'
import { preferTranslateParams } from './prefer-translate-params.rule'

/** Rules for application code; all of them are part of the `recommended` config. */
export const applicationRules = {
  'no-subscribe-assignment': noSubscribeAssignment,
  'no-translate-instant': noTranslateInstant,
  'prefer-translate-params': preferTranslateParams,
} as const

/** Rules for test files; they are only part of the `testing` config. */
export const testingRules = {
  'no-focused-or-skipped-tests': noFocusedOrSkippedTests,
  'no-logic-in-tests': noLogicInTests,
  'no-non-public-access-in-tests': noNonPublicAccessInTests,
} as const

export const rules = { ...applicationRules, ...testingRules } as const
