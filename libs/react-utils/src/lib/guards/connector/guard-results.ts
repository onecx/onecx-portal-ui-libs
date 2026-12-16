import type { GuardRedirect, SyncedGuardResult } from '@onecx/react-webcomponents'

export const guardFailure = Symbol('guardFailure')
export type GuardEvaluation = SyncedGuardResult | typeof guardFailure

/** Combine activation results, preferring the first redirect over a denial. */
export function combineActivations(results: GuardEvaluation[]): SyncedGuardResult {
  if (results.includes(guardFailure)) return false
  return results.find((result): result is GuardRedirect => typeof result === 'object') ?? !results.includes(false)
}

/** A deactivation denial must prevent every redirect, including activation redirects. */
export function combineNavigation(deactivations: GuardEvaluation[], activations: GuardEvaluation[]): SyncedGuardResult {
  if (deactivations.includes(false) || [...deactivations, ...activations].includes(guardFailure)) return false
  return (
    deactivations.find((result): result is GuardRedirect => typeof result === 'object') ??
    combineActivations(activations)
  )
}
