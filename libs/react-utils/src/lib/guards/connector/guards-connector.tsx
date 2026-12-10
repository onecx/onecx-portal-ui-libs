import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPath } from 'react-router'
import { Gatherer } from '@onecx/accelerator'
import { useSyncedNavigation } from '@onecx/react-webcomponents'
import { GUARD_MODE } from '../model/guard-navigation.model'
import { GUARDS_GATHERER_NAME, type GuardResultRequest, type GuardResultResponse } from '../services/guards-gatherer'
import { combineToBoolean, logGuardsDebug } from '../utils/guards-utils.utils'
import { createLogger } from '../utils/logger.utils'
import { GuardsRegistry, GuardsRegistryContext } from './guards-registry'

const logger = createLogger('GuardsConnector')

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
 * (`NAVIGATION_REQUESTED`); any `false` cancels the navigation.
 *
 * `withApp` and `withRemote` render it; render it yourself only when composing providers by hand.
 * @param props.children - content whose guards are connected.
 */
export function GuardsConnector({ children }: Readonly<{ children?: ReactNode }>) {
  const { registerNavigationGuard, toDeploymentRelativeUrl } = useSyncedNavigation()
  const [registry] = useState(() => new GuardsRegistry())

  // Read inside long-lived callbacks so they see the latest API without reconnecting.
  const toDeploymentRelativeUrlRef = useRef(toDeploymentRelativeUrl)
  useLayoutEffect(() => {
    toDeploymentRelativeUrlRef.current = toDeploymentRelativeUrl
  })

  useLayoutEffect(() => {
    const gatherer = new Gatherer<GuardResultRequest, GuardResultResponse>(GUARDS_GATHERER_NAME, 1, () =>
      // Guard checks requested by other apps are not evaluated yet; allowing keeps them unblocked.
      Promise.resolve(true)
    )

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
      const relativeUrl = toDeploymentRelativeUrlRef.current(createPath(to))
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

  return <GuardsRegistryContext.Provider value={registry}>{children}</GuardsRegistryContext.Provider>
}
