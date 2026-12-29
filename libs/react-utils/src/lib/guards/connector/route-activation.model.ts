import { matchRoutes, type Location, type RouteObject } from 'react-router'
import type { GuardMode } from '../model/guard-navigation.model'
import type { SyncedActivateContext, SyncedCanActivateGuard } from './guards-registry'
import { LazyRouteHandleResolver } from './lazy-route-handle'

/** Route policy stored in a React Router route's `handle.onecx` property. */
export interface RouteActivationPolicy {
  /** Checks entry when this route owns the destination pathname or is the final match. */
  canActivate?: SyncedCanActivateGuard
  /** Checks entry to matched descendants, including a nonempty splat. */
  canActivateChild?: SyncedCanActivateGuard
}

/** A route handle can contain application metadata alongside its OneCX policy. */
export interface OnecxRouteHandle {
  /** OneCX activation policies for this route. */
  onecx?: RouteActivationPolicy
}

/** A match produced from the configured route tree for the target location. */
export type ActivationRouteMatch = NonNullable<ReturnType<typeof matchRoutes>>[number]

/** The complete target branch and the match whose policy is being evaluated. */
export interface ActivationRouteContext {
  /** All matches, ordered from root to destination. */
  matches: readonly ActivationRouteMatch[]
  /** The match declaring the policy currently being evaluated. */
  match: ActivationRouteMatch
}

/**
 * Pre-registers policies on a complete React Router route definition tree.
 * Supplying data-router objects matches their definitions but does not integrate a `RouterProvider`.
 */
export interface CanActivateRouteRegistration {
  /** Complete matching tree, including definitions normally rendered in separate nested Routes. */
  routes: RouteObject[]
  /** Router basename, optionally derived from the app base path. Defaults to `/`. */
  basename?: string | ((appBasePath: string | undefined) => string)
}

interface RouteGuardInvocation {
  guard: SyncedCanActivateGuard
  context: SyncedActivateContext
}

/** Resolves target policies without rendering or navigating. */
export class RouteActivationResolver {
  private readonly handles = new LazyRouteHandleResolver()

  /** Resolves matching policies and their target context, including lazy handles. */
  async resolve(
    registration: CanActivateRouteRegistration,
    appBasePath: string | undefined,
    target: { location: Location; mode: GuardMode }
  ): Promise<RouteGuardInvocation[]> {
    const { basename = '/' } = registration
    const base = typeof basename === 'function' ? basename(appBasePath) : basename
    if (!base.startsWith('/')) {
      throw new Error('CanActivate route basename must be an absolute path starting with "/".')
    }
    const matches = matchRoutes(registration.routes, target.location, base)
    if (!matches) return []
    const resolved = await Promise.all(
      matches.map(async (match) => ({
        ...match,
        route: { ...match.route, handle: await this.handles.resolve(match.route) },
      }))
    )
    return resolved.flatMap((match, index) => routeInvocations({ match, matches: resolved, index, target }))
  }
}

function routeInvocations(options: {
  match: ActivationRouteMatch
  matches: ActivationRouteMatch[]
  index: number
  target: { location: Location; mode: GuardMode }
}): RouteGuardInvocation[] {
  const { match, matches, index, target } = options
  const policy = routePolicy(match.route)
  const last = matches.at(-1)
  const own = index === matches.length - 1 || (last !== undefined && samePath(match.pathnameBase, last.pathname))
  const descendants = index < matches.length - 1 || hasSplatDescendant(match)
  const context = { ...target, params: match.params, route: { matches, match } }
  const guards = [own && policy?.canActivate, descendants && policy?.canActivateChild]
  return guards.flatMap((guard) => (guard ? [{ guard, context }] : []))
}

function routePolicy(route: ActivationRouteMatch['route']): RouteActivationPolicy | undefined {
  const handle = route.handle as OnecxRouteHandle | undefined
  const policy = handle?.onecx
  if (policy !== undefined && (typeof policy !== 'object' || policy === null || Array.isArray(policy))) {
    throw new Error('Invalid route activation policy declaration.')
  }
  if (
    (policy?.canActivate !== undefined && typeof policy.canActivate !== 'function') ||
    (policy?.canActivateChild !== undefined && typeof policy.canActivateChild !== 'function')
  ) {
    throw new Error('Route activation policies must be functions.')
  }
  return policy
}

function hasSplatDescendant(match: ActivationRouteMatch): boolean {
  return Boolean(match.route.path?.endsWith('*') && !samePath(match.pathname, match.pathnameBase))
}

function samePath(first: string, second: string): boolean {
  return withoutTrailingSlashes(first) === withoutTrailingSlashes(second)
}

// Linear scan: a regex such as /\/+$/ backtracks quadratically on long runs of slashes.
function withoutTrailingSlashes(value: string): string {
  let end = value.length
  while (end > 0 && value[end - 1] === '/') end -= 1
  return value.slice(0, end)
}
