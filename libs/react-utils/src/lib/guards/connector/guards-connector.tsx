import { useInsertionEffect, useRef, useState, type ReactNode } from 'react'
import { createPath, parsePath, useLocation, type Location } from 'react-router'
import { Gatherer } from '@onecx/accelerator'
import { useSyncedNavigation, type SyncedNavigationApi } from '@onecx/react-webcomponents'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { GUARDS_GATHERER_NAME, type GuardResultRequest, type GuardResultResponse } from '../services/guards-gatherer'
import { combineToBoolean, logGuardsDebug } from '../utils/guards-utils.utils'
import { createLogger } from '../utils/logger.utils'
import { GuardsRegistry, GuardsRegistryContext } from './guards-registry'
import { resolveCanActivatePaths, type PreRegisteredCanActivateGuard } from './can-activate-registration.model'
import { useInitialRouteGate } from './use-initial-route-gate'
import { useShellLocationGuards } from './use-shell-location-guards'

const logger = createLogger('GuardsConnector')

// Same normalisation as GuardsGatherer, so requests of React and Angular apps use the same URL shape.
function normalizeUrl(url: string): string {
  const withLeadingSlash = url.startsWith('/') ? url : `/${url}`
  return withLeadingSlash.endsWith('/') && withLeadingSlash.length > 1
    ? withLeadingSlash.slice(0, -1)
    : withLeadingSlash
}

/** Options for configuring a `GuardsConnector`. */
export interface GuardsConnectorProps {
  /** Content whose guards are connected. */
  children?: ReactNode
  /** Pre-registers activation guards before descendant content renders. Fixed for this connector's lifetime. */
  canActivateGuards?: readonly PreRegisteredCanActivateGuard[]
}

interface LatestNavigationState extends Pick<
  SyncedNavigationApi,
  'appBasePath' | 'toDeploymentRelativeUrl' | 'toAbsoluteUrl'
> {
  location: Location
}

interface LatestNavigationStateRef {
  current: LatestNavigationState
}

/**
 * Connects pre-registered activation guards and guards registered with `useCanDeactivate` / `useCanActivate`
 * to the enclosing `SyncedRouterProvider` and the cross-app guard protocol (`GuardGatherer` v1), like the
 * Angular `WebcomponentConnector` does for Angular apps.
 *
 * Own navigations (`navigate()`, `<Link>`) first ask every other app on the page, then run the local guards
 * (`NAVIGATION_REQUESTED`); any `false` cancels the navigation. Guard checks requested by other apps run the
 * canDeactivate guards (current location → requested URL) and the matching canActivate guards (`GUARD_CHECK`)
 * and answer with the result, without navigating. When the router follows the Shell, the guards run in
 * `ROUTER_SYNC` mode: denials are ignored, but activation redirects start a new navigation. For the Current App
 * (`entrypoint: 'app'`) the canActivate guards of the initial location run before children render
 * (`INITIAL_ROUTER_SYNC`); if they deny it, the Shell is asked to revert the navigation
 * (`revertNavigation`). Initial guards must be pre-registered; descendants cannot register while gated.
 * Browser traversals run the local guards; other React routers sharing the coordinator run their own guards.
 * A traversal whose guards redirect is restored and the redirect is then applied as a guarded replacement.
 * Failed guards and cross-app gathers are logged and deny navigation; failed incoming checks answer `false`.
 *
 * `withApp` and `withRemote` render it; render it yourself only when composing providers by hand.
 * @param props.children - content whose guards are connected.
 * @param props.canActivateGuards - guards installed before descendants render or run layout effects.
 */
export function GuardsConnector({ children, canActivateGuards = [] }: Readonly<GuardsConnectorProps>) {
  const navigation = useSyncedNavigation()
  const location = useLocation()
  const latestRef = useLatestNavigationState(location, navigation)
  const [registry] = useState(() => createRegistry(canActivateGuards, () => latestRef.current.appBasePath))

  useCrossAppGuardProtocol(navigation.registerNavigationGuard, registry, latestRef)
  useShellLocationGuards(navigation, registry)
  const admitted = useInitialRouteGate(navigation, registry, location)
  return <GuardsRegistryContext.Provider value={registry}>{admitted ? children : null}</GuardsRegistryContext.Provider>
}

function useLatestNavigationState(location: Location, navigation: SyncedNavigationApi): LatestNavigationStateRef {
  const latestRef = useRef({ location, ...navigation })
  useInsertionEffect(() => {
    latestRef.current = { location, ...navigation }
  })
  return latestRef
}

function useCrossAppGuardProtocol(
  registerNavigationGuard: SyncedNavigationApi['registerNavigationGuard'],
  registry: GuardsRegistry,
  latestRef: LatestNavigationStateRef
): void {
  useInsertionEffect(() => {
    const gatherer = new Gatherer<GuardResultRequest, GuardResultResponse>(
      GUARDS_GATHERER_NAME,
      1,
      createGuardCheckAnswer(registry, latestRef)
    )
    const unregister = registerNavigationGuard(createOwnNavigationGuard(registry, latestRef, gatherer))
    return () => {
      unregister()
      gatherer.destroy()
    }
  }, [registerNavigationGuard, registry])
}

function createGuardCheckAnswer(
  registry: GuardsRegistry,
  latestRef: LatestNavigationStateRef
): (request: GuardResultRequest) => Promise<GuardResultResponse> {
  return async ({ url }) => {
    try {
      const { location, toAbsoluteUrl } = latestRef.current
      const target = {
        pathname: '/',
        search: '',
        hash: '',
        state: null,
        key: 'default',
        ...parsePath(toAbsoluteUrl(url)),
      }
      return await registry.canNavigateForCheck(location, target)
    } catch (error) {
      logger.warn('Guard check failed, denying request:', url, error)
      return false
    }
  }
}

function createOwnNavigationGuard(
  registry: GuardsRegistry,
  latestRef: LatestNavigationStateRef,
  gatherer: Gatherer<GuardResultRequest, GuardResultResponse>
): Parameters<SyncedNavigationApi['registerNavigationGuard']>[0] {
  return async ({ action, from, to }) => {
    const relativeUrl = latestRef.current.toDeploymentRelativeUrl(createPath(to))
    if (action !== 'pop' && relativeUrl !== undefined && !(await allowsOtherApps(gatherer, relativeUrl))) {
      logGuardsDebug('Navigation denied by another app:', relativeUrl)
      return false
    }
    if (relativeUrl === undefined) {
      logGuardsDebug('Target outside the deployment path, not asking other apps:', to)
    }
    return registry.canNavigateWithRedirect(GUARD_MODE.NAVIGATION_REQUESTED, from, to)
  }
}

async function allowsOtherApps(
  gatherer: Gatherer<GuardResultRequest, GuardResultResponse>,
  relativeUrl: string
): Promise<boolean> {
  try {
    return combineToBoolean(await gatherer.gather({ url: normalizeUrl(relativeUrl) }))
  } catch (error) {
    logger.warn('Could not gather guard results of other apps, denying navigation:', error)
    return false
  }
}

function createRegistry(
  registrations: readonly PreRegisteredCanActivateGuard[],
  getAppBasePath: () => string | undefined
): GuardsRegistry {
  const registry = new GuardsRegistry()
  for (const registration of registrations) {
    if ('routes' in registration) {
      registry.addRouteActivation(registration, getAppBasePath)
    } else {
      registry.addCanActivate(() => resolveCanActivatePaths(registration.path, getAppBasePath()), registration.guard)
    }
  }
  return registry
}
