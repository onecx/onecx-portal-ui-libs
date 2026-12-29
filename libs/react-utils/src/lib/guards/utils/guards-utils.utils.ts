import type { GuardResult, MaybePromise } from './guard-types.utils'
import { createLogger } from './logger.utils'

const logger = createLogger('guards-utils')

/**
 * Log guard-related debug information.
 * @param args - values to log.
 */
export function logGuardsDebug(...args: unknown[]): void {
  logger.debug('Guards:', ...args)
}

/**
 * Execute router sync guard logic (always true).
 * @returns true.
 */
export function executeRouterSyncGuard(): boolean {
  logGuardsDebug('Was RouterSync, returning true.')
  return true
}

/**
 * Combine guard results into a boolean.
 * @param results - guard results to combine.
 * @returns false if any guard is false, otherwise true.
 */
export function combineToBoolean(results: GuardResult[]): boolean {
  if (results.some((result) => result === false)) {
    return false
  }

  return true
}

/**
 * Normalize a URL for the guard protocol: a leading slash and no trailing slash, except for the root.
 * Keeps requests of React and Angular apps in the same URL shape.
 * @param url - URL to normalize.
 * @returns the normalized URL.
 */
export function normalizeGuardUrl(url: string): string {
  const withLeadingSlash = url.startsWith('/') ? url : `/${url}`
  return withLeadingSlash.endsWith('/') && withLeadingSlash.length > 1
    ? withLeadingSlash.slice(0, -1)
    : withLeadingSlash
}

/**
 * Normalize sync or async value into a Promise.
 * @param maybePromise - sync or async value.
 * @returns Promise that resolves to the value.
 */
export function resolveToPromise<T>(maybePromise: MaybePromise<T>): Promise<T> {
  return maybePromise instanceof Promise ? maybePromise : Promise.resolve(maybePromise)
}
