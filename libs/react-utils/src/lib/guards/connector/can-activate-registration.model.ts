import type { SyncedCanActivateGuard } from './guards-registry'
import type { CanActivateRouteRegistration } from './route-activation.model'

/**
 * Path patterns for a pre-registered activation guard, optionally derived from the app base path.
 * The base path can be undefined for remotes, so factories must return a valid absolute fallback in that case.
 */
export type CanActivatePath =
  string | readonly string[] | ((appBasePath: string | undefined) => string | readonly string[])

/** A canActivate guard installed before the connector renders its descendants. */
export interface CanActivateGuardRegistration {
  /** Absolute path pattern(s), or a function that derives them from the current app base path. */
  path: CanActivatePath
  /** Guard run when a target location matches one of the path patterns. */
  guard: SyncedCanActivateGuard
}

/** A pre-registered path guard or route tree with activation policies. */
export type PreRegisteredCanActivateGuard = CanActivateGuardRegistration | CanActivateRouteRegistration

/**
 * Resolves a registration path to the array expected by the guard registry.
 * @throws Error when the result is empty or contains a non-absolute path.
 */
export function resolveCanActivatePaths(path: CanActivatePath, appBasePath: string | undefined): string[] {
  const resolved = typeof path === 'function' ? path(appBasePath) : path
  const paths = typeof resolved === 'string' ? [resolved] : [...resolved]
  if (paths.length === 0 || paths.some((candidate) => !candidate.startsWith('/'))) {
    throw new Error('CanActivate registration paths must be absolute paths starting with "/".')
  }
  return paths
}
