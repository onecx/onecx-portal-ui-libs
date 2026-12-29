/** Maximum number of chained redirects followed before navigation is denied. */
export const MAX_REDIRECT_DEPTH = 16

/** Redirect to an absolute router URL within the current application's base path. */
export interface GuardRedirect {
  /** Absolute pathname with optional search and hash. */
  redirectTo: string
}

/** Result of a synced navigation guard. */
export type SyncedGuardResult = boolean | GuardRedirect

/** Validate and canonicalize an app-local redirect; unknown app bases fail closed. */
export function resolveGuardRedirect(redirect: GuardRedirect, appBasePath: string | undefined): string | undefined {
  const target = redirect.redirectTo
  if (!appBasePath || typeof target !== 'string' || !target.startsWith('/') || target.startsWith('//')) return undefined
  try {
    const url = new URL(target, window.location.origin)
    if (
      url.origin !== window.location.origin ||
      (appBasePath !== '/' && url.pathname !== appBasePath && !url.pathname.startsWith(`${appBasePath}/`))
    ) {
      return undefined
    }
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return undefined
  }
}
