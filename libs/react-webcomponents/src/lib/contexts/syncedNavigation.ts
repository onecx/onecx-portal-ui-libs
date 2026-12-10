import { createContext, useContext } from 'react'
import type { Location } from 'react-router'

/**
 * What a synced router is mounted for. Mirrors the Angular `WebcomponentConnector` entrypoint types.
 * - `app`: the Current App. Waits for the app base before routing and only follows URLs under its own base.
 * - `remote`: a Remote Component (slot). Follows every URL inside the deployment path.
 * Leaving it undefined keeps the plain behaviour: no waiting, follows every URL inside the deployment path.
 */
export type SyncedRouterEntrypoint = 'app' | 'remote'

/** An own navigation of the app (`navigate()`, `<Link>`) before it is written to history. */
export interface SyncedNavigationRequest {
  action: 'push' | 'replace'
  /** The location the router currently shows. */
  from: Location
  /** The requested location (absolute pathname, search, hash, state). Its `key` is not assigned yet. */
  to: Location
}

/**
 * Consulted before an own navigation writes history. Return (or resolve) `false` to cancel it.
 * A guard that throws or rejects counts as `true` (allow), like the existing guard wrappers.
 */
export type SyncedNavigationGuard = (request: SyncedNavigationRequest) => boolean | Promise<boolean>

/**
 * A location change applied by the router.
 * - `app`: an own navigation, written to history.
 * - `browser`: back/forward (popstate).
 * - `shell`: followed from `window.location` after a `CurrentLocationTopic` event, without a history write.
 */
export interface SyncedLocationChange {
  source: 'app' | 'browser' | 'shell'
  from: Location
  to: Location
}

export type SyncedLocationListener = (change: SyncedLocationChange) => void

/** Navigation API of a `SyncedRouterProvider`, for integrations such as the guard connector in `@onecx/react-utils`. */
export interface SyncedNavigationApi {
  entrypoint: SyncedRouterEntrypoint | undefined
  /**
   * Absolute path of the app's base (deployment path + `MfeInfo.baseHref`), without trailing slash, e.g.
   * `/shell/workspace/my-app`. `undefined` while unknown or when no `currentMfe` is available.
   */
  appBasePath: string | undefined
  /** Registers a guard for own navigations. Returns the unregister function. */
  registerNavigationGuard(guard: SyncedNavigationGuard): () => void
  /** Notified synchronously when the router applies a location change (before React renders it). Returns unsubscribe. */
  subscribeLocationChanges(listener: SyncedLocationListener): () => void
  /** Absolute router URL → deployment-relative URL with a leading slash (`/workspace/app/x?y#z`), as used by the guard protocol. */
  toDeploymentRelativeUrl(absoluteUrl: string): string | undefined
  /** Deployment-relative URL (with or without leading slash) → absolute router URL. */
  toAbsoluteUrl(deploymentRelativeUrl: string): string
}

export const SyncedNavigationContext = createContext<SyncedNavigationApi | undefined>(undefined)

/**
 * Returns the navigation API of the enclosing `SyncedRouterProvider`.
 * @throws Error when used outside a `SyncedRouterProvider`.
 */
export const useSyncedNavigation = (): SyncedNavigationApi => {
  const api = useContext(SyncedNavigationContext)
  if (!api) {
    throw new Error('useSyncedNavigation must be used within a SyncedRouterProvider')
  }
  return api
}
