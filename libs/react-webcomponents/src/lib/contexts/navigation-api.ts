import { isBrowserTraversalPending } from './browser-traversal'
import type { createSyncedNavigator } from './create-synced-navigator'
import type { ShellRequestListeners } from './shell-request-listeners'
import type { TraversalListener } from './traversal-notification'
import { getDeploymentPrefix, toShellUrl } from './use-shell-location'
import type {
  SyncedLocationListener,
  SyncedNavigationApi,
  SyncedNavigationGuard,
  SyncedRouterEntrypoint,
  SyncedShellGuard,
} from './syncedNavigation'

/** Inputs of the API exposed through `useSyncedNavigation()`. */
export interface NavigationApiOptions {
  entrypoint: SyncedRouterEntrypoint | undefined
  appBasePath: string | undefined
  redirectBasePath: string | undefined
  navigator: ReturnType<typeof createSyncedNavigator>
  guards: { current: { guard: SyncedNavigationGuard }[] }
  listeners: { current: { listener: SyncedLocationListener }[] }
  traversalListeners: { current: TraversalListener[] }
  shellGuards: { current: { guard: SyncedShellGuard }[] }
  shellRequestListeners: ShellRequestListeners
}

type NavigationRegistrations = Pick<
  SyncedNavigationApi,
  'registerNavigationGuard' | 'subscribeLocationChanges' | 'subscribeBrowserTraversals' | 'registerShellGuard'
>

function registerNavigationListener<T>(registrations: { current: T[] }, registration: T): () => void {
  registrations.current = [...registrations.current, registration]
  return () => {
    registrations.current = registrations.current.filter((entry) => entry !== registration)
  }
}

function createNavigationRegistrations(options: NavigationApiOptions): NavigationRegistrations {
  const { guards, listeners, traversalListeners, shellGuards } = options
  return {
    registerNavigationGuard: (guard) => registerNavigationListener(guards, { guard }),
    subscribeLocationChanges: (listener) => registerNavigationListener(listeners, { listener }),
    subscribeBrowserTraversals: (listener) => registerNavigationListener(traversalListeners, { listener }),
    registerShellGuard: (guard) => registerNavigationListener(shellGuards, { guard }),
  }
}

function createNavigationTransforms(): Pick<SyncedNavigationApi, 'toDeploymentRelativeUrl' | 'toAbsoluteUrl'> {
  return {
    toDeploymentRelativeUrl: (absoluteUrl) => {
      const shellUrl = toShellUrl(absoluteUrl)
      return shellUrl === undefined ? undefined : `/${shellUrl}`
    },
    toAbsoluteUrl: (deploymentRelativeUrl) => `${getDeploymentPrefix()}${deploymentRelativeUrl.replace(/^\//, '')}`,
  }
}

/**
 * Creates the API exposed through `useSyncedNavigation()`.
 * Registrations are wrapped so registering the same function twice yields two independent registrations.
 */
export function createNavigationApi(options: NavigationApiOptions): SyncedNavigationApi {
  const { entrypoint, appBasePath, redirectBasePath, navigator, shellRequestListeners } = options
  return {
    entrypoint,
    appBasePath,
    redirectBasePath,
    replaceWithResult: navigator.replaceWithResult,
    ...createNavigationRegistrations(options),
    isBrowserTraversalPending,
    subscribeShellLocationRequests: shellRequestListeners.subscribe,
    subscribeShellLocationFailures: shellRequestListeners.subscribeFailure,
    ...createNavigationTransforms(),
  }
}
