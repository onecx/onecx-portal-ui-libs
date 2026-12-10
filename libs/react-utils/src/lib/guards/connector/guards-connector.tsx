import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPath, parsePath, useLocation, type Location } from 'react-router'
import { Gatherer } from '@onecx/accelerator'
import { EventsTopic } from '@onecx/integration-interface'
import { useSyncedNavigation } from '@onecx/react-webcomponents'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { GUARDS_GATHERER_NAME, type GuardResultRequest, type GuardResultResponse } from '../services/guards-gatherer'
import { combineToBoolean, logGuardsDebug } from '../utils/guards-utils.utils'
import { createLogger } from '../utils/logger.utils'
import { GuardsRegistry, GuardsRegistryContext } from './guards-registry'

const logger = createLogger('GuardsConnector')

// The Shell answers `revertNavigation` with history.back(), moving the shared URL back to where it came from.
async function publishRevertNavigation(): Promise<void> {
  const eventsTopic = new EventsTopic()
  try {
    await eventsTopic.publish({ type: 'revertNavigation' })
  } catch (error) {
    logger.error('Could not publish revertNavigation:', error)
  } finally {
    // Destroyed only after the publish resolved: resolving needs the topic's own message listener.
    eventsTopic.destroy()
  }
}

// Same normalisation as GuardsGatherer, so requests of React and Angular apps use the same URL shape.
function normalizeUrl(url: string): string {
  const withLeadingSlash = url.startsWith('/') ? url : `/${url}`
  return withLeadingSlash.endsWith('/') && withLeadingSlash.length > 1
    ? withLeadingSlash.slice(0, -1)
    : withLeadingSlash
}

/**
 * Connects the guards registered with `useCanDeactivate` / `useCanActivate` to the enclosing
 * `SyncedRouterProvider` and to the cross-app guard protocol (`GuardGatherer` v1), like the Angular
 * `WebcomponentConnector` does for Angular apps.
 *
 * Own navigations (`navigate()`, `<Link>`) first ask every other app on the page, then run the local guards
 * (`NAVIGATION_REQUESTED`); any `false` cancels the navigation. Guard checks requested by other apps run the
 * canDeactivate guards (current location → requested URL) and the matching canActivate guards (`GUARD_CHECK`)
 * and answer with the result, without navigating. When the router follows the Shell, the guards run in
 * `ROUTER_SYNC` mode and their result is ignored, because the shared URL has already moved. For the Current App
 * (`entrypoint: 'app'`) the canActivate guards of the initial location run once on mount
 * (`INITIAL_ROUTER_SYNC`); if they deny it, the Shell is asked to revert the navigation (`revertNavigation`).
 *
 * `withApp` and `withRemote` render it; render it yourself only when composing providers by hand.
 * @param props.children - content whose guards are connected.
 */
export function GuardsConnector({ children }: Readonly<{ children?: ReactNode }>) {
  const { entrypoint, registerNavigationGuard, subscribeLocationChanges, toDeploymentRelativeUrl, toAbsoluteUrl } =
    useSyncedNavigation()
  const location = useLocation()
  const [registry] = useState(() => new GuardsRegistry())

  // Read inside long-lived callbacks so they see the latest values without reconnecting.
  const latestRef = useRef({ location, toDeploymentRelativeUrl, toAbsoluteUrl })
  useLayoutEffect(() => {
    latestRef.current = { location, toDeploymentRelativeUrl, toAbsoluteUrl }
  })

  useLayoutEffect(() => {
    // Another app asks whether this app lets the shared URL move to `request.url`. Unlike GuardsGatherer this
    // runs the guards directly instead of a fake navigation, so nothing is navigated or written to history.
    const answerGuardCheck = async ({ url }: GuardResultRequest): Promise<GuardResultResponse> => {
      const { location: current, toAbsoluteUrl: toAbsolute } = latestRef.current
      let target: Location
      try {
        target = { pathname: '/', search: '', hash: '', state: null, key: 'default', ...parsePath(toAbsolute(url)) }
      } catch (error) {
        // The Gatherer waits for every answer, so a rejection would block the requesting app forever.
        logger.warn('Could not resolve guard check URL, allowing:', url, error)
        return true
      }
      return registry.canNavigate(GUARD_MODE.GUARD_CHECK, current, target)
    }

    const gatherer = new Gatherer<GuardResultRequest, GuardResultResponse>(GUARDS_GATHERER_NAME, 1, answerGuardCheck)

    const askOtherApps = async (url: string): Promise<GuardResultResponse[]> => {
      try {
        return await gatherer.gather({ url })
      } catch (error) {
        // Without an initialised accelerator there are no other apps to ask.
        logger.warn('Could not gather guard results of other apps, continuing without them:', error)
        return []
      }
    }

    const unregister = registerNavigationGuard(async ({ from, to }) => {
      const relativeUrl = latestRef.current.toDeploymentRelativeUrl(createPath(to))
      if (relativeUrl === undefined) {
        // No other app can route to a URL outside the deployment path, so only the local guards decide.
        logGuardsDebug('Target outside the deployment path, not asking other apps:', to)
      } else if (!combineToBoolean(await askOtherApps(normalizeUrl(relativeUrl)))) {
        logGuardsDebug('Navigation denied by another app:', relativeUrl)
        return false
      }
      return registry.canNavigate(GUARD_MODE.NAVIGATION_REQUESTED, from, to)
    })

    return () => {
      unregister()
      gatherer.destroy()
    }
  }, [registerNavigationGuard, registry])

  useLayoutEffect(
    () =>
      subscribeLocationChanges(({ source, from, to }) => {
        // Only a Shell follow is a router sync. Own navigations ran their guards before the history write, and
        // back/forward traversals are not guarded.
        if (source !== 'shell') {
          return
        }
        // The shared URL has already moved, so like Angular's ROUTER_SYNC the result cannot veto it. The guards
        // still run so they can react (for example reset state); the listener must not wait for them.
        registry
          .canNavigate(GUARD_MODE.ROUTER_SYNC, from, to)
          .then((allowed) => logGuardsDebug('Router sync guards finished, result ignored:', allowed))
          .catch((error: unknown) => logger.error('Router sync guards failed:', error))
      }),
    [subscribeLocationChanges, registry]
  )

  // A plain effect on purpose: descendants register their guards in layout effects, which all run before it.
  // The check runs in the background, so rendering is never blocked.
  useEffect(() => {
    // Only the Current App owns the page's route; a Remote Component cannot reject the URL it is shown on.
    if (entrypoint !== 'app') {
      return
    }
    let active = true
    void registry.canActivate(GUARD_MODE.INITIAL_ROUTER_SYNC, latestRef.current.location).then(async (allowed) => {
      // `active` is false after unmount, including StrictMode's simulated one: never revert twice.
      if (allowed || !active) {
        return
      }
      logger.warn(
        'Initial router sync failed, reverting navigation. This is expected when the app was loaded and the initial navigation was made to a guarded route.'
      )
      await publishRevertNavigation()
    })
    return () => {
      active = false
    }
  }, [entrypoint, registry])

  return <GuardsRegistryContext.Provider value={registry}>{children}</GuardsRegistryContext.Provider>
}
