import { createContext, useContext } from 'react'
import type { Location } from 'react-router'
import type { SyncedGuardResult } from './guard-redirect'
import type { NavigationOutcome } from './navigation-activity'

/**
 * What a synced router is mounted for. Mirrors the Angular `WebcomponentConnector` entrypoint types.
 * - `app`: the Current App. Waits for the app base before routing and only follows URLs under its own base.
 * - `remote`: a Remote Component (slot). Follows every URL inside the deployment path.
 * Leaving it undefined keeps the plain behaviour: no waiting, follows every URL inside the deployment path.
 */
export type SyncedRouterEntrypoint = 'app' | 'remote'

/** A navigation checked before an app write or after a browser traversal. */
export interface SyncedNavigationRequest {
  action: 'push' | 'replace' | 'pop'
  /** The location the router currently shows. */
  from: Location
  /** The requested location (absolute pathname, search, hash, state). Own writes have not yet assigned a `key`. */
  to: Location
}

/**
 * Consulted before an own navigation writes history or after a browser traversal. Return (or resolve) `false`
 * to cancel it. A rejected traversal attempts to replace the traversed entry with the previous location;
 * a failed restoration is logged and the browser location is followed instead.
 * `{ redirectTo }` redirects to an absolute URL inside the current app. Redirects are rechecked, and invalid
 * destinations, missing app bases and cycles deny navigation. A redirected traversal is restored first and the
 * redirect then replaces the restored entry; a `false` of any traversal guard prevents the redirect.
 * A guard that throws or rejects counts as `false` (deny).
 */
export type SyncedNavigationGuard = (request: SyncedNavigationRequest) => SyncedGuardResult | Promise<SyncedGuardResult>

/** A failed browser traversal announcement by this router. */
export interface BrowserTraversalPublicationFailure {
  /** Deployment-relative URL whose announcement failed. */
  readonly url: string
  /** The transport error. */
  readonly error: unknown
  /** Whether the transport threw before returning or rejected its returned promise. */
  readonly phase: 'synchronous' | 'asynchronous'
  /** A thrown or rejected publish can happen after the transport has sent the message. */
  readonly delivery: 'unknown'
}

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

/** Checks a Shell location before it is shown. False does not veto an agreed Shell location. */
export type SyncedShellGuard = (change: Pick<SyncedLocationChange, 'from' | 'to'>) => Promise<SyncedGuardResult>

/** Navigation API of a `SyncedRouterProvider`, for integrations such as the guard connector in `@onecx/react-utils`. */
export interface SyncedNavigationApi {
  entrypoint: SyncedRouterEntrypoint | undefined
  /**
   * Absolute path of the app's base (deployment path + `MfeInfo.baseHref`), without trailing slash, e.g.
   * `/shell/workspace/my-app`. `undefined` while unknown or when no `currentMfe` is available.
   */
  appBasePath: string | undefined
  /** Scope for redirect destinations: the app base, or the deployment path for a Remote Component. */
  redirectBasePath?: string
  /** Registers a guard for own navigations and browser traversals. Returns the unregister function. */
  registerNavigationGuard(guard: SyncedNavigationGuard): () => void
  /**
   * Replaces an app URL and reports its outcome, including any superseding navigation.
   * A document-navigation fallback reports `applied` once initiated, not when the document finishes loading.
   */
  replaceWithResult?(url: string): Promise<NavigationOutcome>
  /** Notified synchronously when the router applies a location change (before React renders it). Returns unsubscribe. */
  subscribeLocationChanges(listener: SyncedLocationListener): () => void
  /** Notified when browser checks start and settle, with the current browser location. */
  subscribeBrowserTraversals?(listener: (phase: 'start' | 'end', location: Location) => void): () => void
  /** Returns whether browser traversal checks are still pending. */
  isBrowserTraversalPending?(): boolean
  /** Registers an asynchronous check before a Shell location is rendered. */
  registerShellGuard?(guard: SyncedShellGuard): () => void
  /** Notified when a Shell target starts checking, before it is applied. */
  subscribeShellLocationRequests?(listener: (location: Location) => void): () => void
  /** Notified when a checked Shell target cannot be redirected safely. */
  subscribeShellLocationFailures?(listener: (location: Location) => void): () => void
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
