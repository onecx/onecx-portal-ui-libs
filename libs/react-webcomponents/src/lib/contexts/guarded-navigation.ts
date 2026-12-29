import { createPath, type Location } from 'react-router'
import { MAX_REDIRECT_DEPTH, resolveGuardRedirect } from './guard-redirect'
import { runNavigationGuard } from './run-navigation-guard'
import type { SyncedNavigationGuard, SyncedNavigationRequest } from './syncedNavigation'
import type { NavigationActivity, NavigationOutcome } from './navigation-activity'

interface GuardedNavigationOptions {
  request: SyncedNavigationRequest
  guards: SyncedNavigationGuard[]
  appBasePath: string | undefined
  isCurrent: () => boolean
  encode: (url: string) => Pick<Location, 'pathname' | 'search' | 'hash'>
  redirectTrail?: readonly string[]
  onRedirectTrail?: (trail: string[]) => void
}

interface CompletionOptions {
  activity: NavigationActivity
  pending: ReturnType<NavigationActivity['start']>
  write: () => boolean
  release: () => void
}

interface GuardedCompletionOptions extends Omit<CompletionOptions, 'write'> {
  guardOptions: GuardedNavigationOptions
  write: (target: Location) => boolean
  onError: (error: unknown) => void
  onObsolete?: () => void
}

interface GuardedStartOptions extends Omit<GuardedCompletionOptions, 'guardOptions' | 'write'> {
  request: () => SyncedNavigationRequest
  guards: SyncedNavigationGuard[]
  appBasePath: string | undefined
  isCurrent: () => boolean
  encode: GuardedNavigationOptions['encode']
  redirectTrail?: readonly string[]
  onRedirectTrail?: (trail: string[]) => void
  write: (target: Location, request: SyncedNavigationRequest) => boolean
}

/** Starts a guarded request and reports its eventual outcome. */
export function startGuardedNavigation(options: GuardedStartOptions): Promise<NavigationOutcome> {
  const { activity, pending, release, write, onError, onObsolete } = options
  const request = readGuardedRequest(options)
  completeGuardedNavigation({
    activity,
    pending,
    release,
    onError,
    onObsolete,
    guardOptions: toGuardOptions(options, request),
    write: (target) => write(target, request),
  })
  return activity.follow(pending)
}

function readGuardedRequest(options: GuardedStartOptions): SyncedNavigationRequest {
  try {
    return options.request()
  } catch (error) {
    denyNavigation(options.activity, options.pending, options.release)
    throw error
  }
}

function toGuardOptions(options: GuardedStartOptions, request: SyncedNavigationRequest): GuardedNavigationOptions {
  const { guards, appBasePath, isCurrent, encode, redirectTrail, onRedirectTrail } = options
  return { request, guards, appBasePath, isCurrent, encode, redirectTrail, onRedirectTrail }
}

/** Performs an unguarded write synchronously while recording its outcome. */
export function completeImmediateNavigation({ activity, pending, write, release }: CompletionOptions): void {
  try {
    if (!write()) denyNavigation(activity, pending, release)
  } catch (error) {
    denyNavigation(activity, pending, release)
    throw error
  } finally {
    release()
  }
}

/** Records the outcome of a guarded write. */
export function completeGuardedNavigation(options: GuardedCompletionOptions): void {
  const { activity, pending, guardOptions, write, onError, release } = options
  void resolveGuardedNavigation(guardOptions)
    .then((target) => {
      if (!guardOptions.isCurrent()) {
        options.onObsolete?.()
        activity.finish(pending, 'denied')
        return
      }
      if (!target || !write(target)) {
        denyNavigation(activity, pending, release)
      }
    })
    .catch((error: unknown) => {
      try {
        denyNavigation(activity, pending, release)
      } finally {
        onError(error)
      }
    })
    .finally(release)
    .catch(onError)
}

function denyNavigation(
  activity: NavigationActivity,
  pending: ReturnType<NavigationActivity['start']>,
  release: () => void
): void {
  try {
    release()
  } finally {
    activity.finish(pending, 'denied')
  }
}

/** Resolve a guarded navigation without applying any refused intermediate location. */
export async function resolveGuardedNavigation(options: GuardedNavigationOptions): Promise<Location | undefined> {
  let target = options.request.to
  const visited = new Set(options.redirectTrail)
  while (visited.size < MAX_REDIRECT_DEPTH && options.isCurrent()) {
    const url = createPath(target)
    if (visited.has(url)) return undefined
    visited.add(url)
    const results = await Promise.all(
      options.guards.map((guard) => runNavigationGuard(guard, { ...options.request, to: target }))
    )
    if (!options.isCurrent() || results.includes(false)) return undefined
    const redirect = results.find((result) => typeof result === 'object')
    if (!redirect) {
      visited.delete(url)
      options.onRedirectTrail?.([...visited])
      return target
    }
    const destination = resolveGuardRedirect(redirect, options.appBasePath)
    if (!destination) return undefined
    target = { ...options.encode(destination), state: null, key: '' }
  }
  return undefined
}
