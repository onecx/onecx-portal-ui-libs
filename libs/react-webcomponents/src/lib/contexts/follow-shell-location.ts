import { createPath, type Location } from 'react-router'
import { MAX_REDIRECT_DEPTH, resolveGuardRedirect } from './guard-redirect'
import type { SyncedShellGuard } from './syncedNavigation'

interface FollowShellOptions {
  from: Location
  to: Location
  guards: SyncedShellGuard[]
  redirectBasePath: string | undefined
  redirectTrail: string[]
  isCurrent: () => boolean
  apply: () => void
  redirect: (url: string, trail: string[]) => Promise<unknown>
  reject: () => void
  onError: (error: unknown) => void
}

/** Checks a Shell target before rendering it, without allowing ordinary denials to veto the Shell. */
export function followShellLocation(options: FollowShellOptions): void {
  const target = createPath(options.to)
  if (options.redirectTrail.includes(target) || options.redirectTrail.length >= MAX_REDIRECT_DEPTH) {
    options.reject()
    return
  }
  if (!options.guards.length) {
    options.apply()
    return
  }
  void Promise.all(
    options.guards.map((guard) => Promise.resolve().then(() => guard({ from: options.from, to: options.to })))
  )
    .then((results) => applyShellResults(options, target, results))
    .catch((error: unknown) => {
      if (!options.isCurrent()) return
      options.reject()
      options.onError(error)
    })
}

function applyShellResults(
  options: FollowShellOptions,
  target: string,
  results: Awaited<ReturnType<SyncedShellGuard>>[]
) {
  if (!options.isCurrent()) return
  const redirect = results.find((result) => typeof result === 'object')
  if (!redirect) {
    options.apply()
    return
  }
  const destination = resolveGuardRedirect(redirect, options.redirectBasePath)
  const trail = [...options.redirectTrail, target]
  if (destination && !trail.includes(destination) && trail.length < MAX_REDIRECT_DEPTH) return options.redirect(destination, trail)
  options.reject()
}
