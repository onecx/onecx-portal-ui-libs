import { useContext, useMemo } from 'react'
import type { Location } from 'react-router'
import { CurrentLocationTopic, type CurrentMfeTopic } from '@onecx/integration-interface'
import { AppStateContext, useTopic } from '@onecx/react-integration-interface'
import { createSyncedNavigator, type SyncedNavigator } from './create-synced-navigator'
import { createNavigationApi } from './navigation-api'
import { useLocationRefs, useNavigationControl, useRouterRegistrations } from './synced-router-refs'
import {
  toBrowserTraversalOptions,
  toNavigatorOptions,
  toShellLocationOptions,
  type RouterWiring,
} from './synced-router-wiring'
import { useApplyLocation, type LocationChangeContext } from './use-apply-location'
import { useBrowserTraversal } from './use-browser-traversal'
import { getDeploymentPrefix, useShellLocation } from './use-shell-location'
import { useResolvedApp } from './useResolvedApp'
import type { SyncedNavigationApi, SyncedRouterEntrypoint } from './syncedNavigation'

/** Inputs of {@link useSyncedRouter}. */
export interface SyncedRouterOptions extends Pick<RouterWiring, 'reportPublicationFailure'> {
  entrypoint: SyncedRouterEntrypoint | undefined
  initialLocation: Location
  setState: LocationChangeContext['setState']
}

/** Navigator, navigation API and app resolution of a synced router. */
export interface SyncedRouter {
  navigator: SyncedNavigator
  navigationApi: SyncedNavigationApi
  currentMfe$: CurrentMfeTopic | undefined
  currentMfe: ReturnType<typeof useResolvedApp>['currentMfe']
}

/**
 * Keeps a router in step with the browser history and the OneCX shell.
 * @param options - entrypoint, initial location and the callbacks that update the provider's state.
 * @returns The navigator and navigation API to provide, and the resolved app.
 */
export function useSyncedRouter(options: SyncedRouterOptions): SyncedRouter {
  const wiring = useRouterWiring(options)
  const navigator = useSyncedNavigator(wiring)
  useBrowserTraversal(toBrowserTraversalOptions(wiring, navigator))
  useShellLocation(toShellLocationOptions(wiring, navigator))
  const navigationApi = useNavigationApi(wiring, navigator, options.entrypoint)
  return { navigator, navigationApi, currentMfe$: wiring.currentMfe$, currentMfe: wiring.app.currentMfe }
}

function useRouterWiring(options: SyncedRouterOptions): RouterWiring {
  const { entrypoint, setState } = options
  const location = useLocationRefs(options.initialLocation)
  const currentLocation$ = useTopic(undefined, CurrentLocationTopic)
  const currentMfe$ = useEntrypointMfeTopic(entrypoint)
  const control = useNavigationControl(location.latestRequest)
  const registrations = useRouterRegistrations()
  const applyLocation = useApplyLocation({ location, activity: control.activity, registrations, setState })
  const app = useResolvedApp(currentMfe$, { knownUrlRef: location.knownUrl, applyLocation })
  return {
    location,
    control,
    registrations,
    app,
    applyLocation,
    redirectBasePath: resolveRedirectBasePath(app.appBasePath, entrypoint),
    currentLocation$,
    currentMfe$,
    reportPublicationFailure: options.reportPublicationFailure,
  }
}

function useEntrypointMfeTopic(entrypoint: SyncedRouterEntrypoint | undefined): CurrentMfeTopic | undefined {
  // The default value of AppStateContext is an empty object, so outside an AppStateProvider there is no topic.
  const appState = useContext(AppStateContext) as { currentMfe$?: CurrentMfeTopic }
  return entrypoint === 'app' ? appState.currentMfe$ : undefined
}

function resolveRedirectBasePath(
  appBasePath: string | undefined,
  entrypoint: SyncedRouterEntrypoint | undefined
): string | undefined {
  return appBasePath ?? (entrypoint === 'remote' ? getDeploymentPrefix().replace(/\/$/, '') || '/' : undefined)
}

function useSyncedNavigator(wiring: RouterWiring): SyncedNavigator {
  const { applyLocation, control, app, redirectBasePath, registrations } = wiring
  const { activity, active } = control
  const { shellState, shellRequestListeners } = registrations
  const appBasePathRef = app.appBasePathRef
  return useMemo(
    () => createSyncedNavigator(toNavigatorOptions(wiring)),
    // Everything else in the wiring is a ref that keeps its identity.
    [applyLocation, activity, appBasePathRef, active, redirectBasePath, shellState, shellRequestListeners]
  )
}

function useNavigationApi(
  wiring: RouterWiring,
  navigator: SyncedNavigator,
  entrypoint: SyncedRouterEntrypoint | undefined
): SyncedNavigationApi {
  const { app, redirectBasePath, registrations } = wiring
  const appBasePath = app.appBasePath
  return useMemo(
    () =>
      createNavigationApi({
        entrypoint,
        appBasePath,
        redirectBasePath,
        navigator,
        guards: registrations.guards,
        listeners: registrations.listeners,
        traversalListeners: registrations.traversalListeners,
        shellGuards: registrations.shellGuards,
        shellRequestListeners: registrations.shellRequestListeners,
      }),
    [entrypoint, appBasePath, redirectBasePath, navigator, registrations.shellRequestListeners]
  )
}
