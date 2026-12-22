import {
  createContext,
  type FC,
  type PropsWithChildren,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { BrowserRouter, useLocation, useNavigate } from 'react-router'
import { CurrentLocationTopic, type CurrentLocationTopicPayload } from '@onecx/integration-interface'
import { useTopic } from '@onecx/react-integration-interface'
import { getLocation } from '@onecx/accelerator'
import { createLogger } from '../utils/logger.utils'

/**
 * React context carrying the current synced location payload.
 */
export const SyncedLocationContext = createContext<CurrentLocationTopicPayload | undefined>(undefined)

const logger = createLogger('RouterSync')

const toUrl = ({ pathname, search, hash }: { pathname: string; search: string; hash: string }) =>
  `${pathname}${search}${hash}`

/**
 * The shell publishes URLs as `location.pathname.substring(deploymentPath.length)` (see `_constructCurrentURL`
 * in the shell and the Angular connector), so they have no leading slash. These helpers use the same rule.
 */
const getDeploymentPrefix = () => {
  const deploymentPath = getLocation().deploymentPath
  return deploymentPath.endsWith('/') ? deploymentPath : `${deploymentPath}/`
}

const toShellUrl = (routerUrl: string) => {
  const prefix = getDeploymentPrefix()
  return routerUrl.startsWith(prefix) ? routerUrl.slice(prefix.length) : undefined
}

const SHELL_SYNC_MARKER = '__onecxShellSync'
const HISTORY_WRAPPER_MARKER = '__onecxRouterSyncWrapped'

type HistoryWrapperState = {
  referenceCount: number
  originalPushState: History['pushState']
  originalReplaceState: History['replaceState']
  wrappedPushState: History['pushState']
  wrappedReplaceState: History['replaceState']
}

const releaseHistorySyncMarker = (history: History, state: HistoryWrapperState) => {
  state.referenceCount -= 1
  if (state.referenceCount > 0) return

  if (history.pushState === state.wrappedPushState) history.pushState = state.originalPushState
  if (history.replaceState === state.wrappedReplaceState) history.replaceState = state.originalReplaceState
  if (history.pushState === state.originalPushState && history.replaceState === state.originalReplaceState) {
    delete (history as unknown as Record<string, unknown>)[HISTORY_WRAPPER_MARKER]
  }
}

/**
 * Install only while a synced router is mounted. The shell checks top-level
 * `isRouterSync` in its history patch, while React Router nests user state under
 * `data.usr`. The shell installs its patch during bootstrap before mounting
 * React remotes, so this wrapper layers over the shell adapter.
 *
 * The wrapper is restored by the last unmount when it is still the top-most patch.
 * If another patch was layered on top, the wrapper stays in the chain as a
 * pass-through (`referenceCount` 0) and is reused by the next mount instead of
 * being stacked again.
 */
const installHistorySyncMarker = (): (() => void) => {
  const history = window.history
  const historyProperties = history as unknown as Record<string, unknown>
  const existingState = historyProperties[HISTORY_WRAPPER_MARKER] as HistoryWrapperState | undefined
  if (existingState) {
    existingState.referenceCount += 1
    if (history.pushState === existingState.originalPushState) history.pushState = existingState.wrappedPushState
    if (history.replaceState === existingState.originalReplaceState) {
      history.replaceState = existingState.wrappedReplaceState
    }
    return () => releaseHistorySyncMarker(history, existingState)
  }

  const propagateShellSyncMarker = (data: unknown) => {
    if (!data || typeof data !== 'object') return data

    const historyData = data as Record<string, unknown>
    const userState = historyData.usr
    if (!userState || typeof userState !== 'object' || !(SHELL_SYNC_MARKER in userState)) {
      return data
    }

    const cleanUserState = Object.fromEntries(Object.entries(userState).filter(([key]) => key !== SHELL_SYNC_MARKER))
    return {
      ...historyData,
      usr: cleanUserState,
      isRouterSync: true,
    }
  }

  const originalPushState = history.pushState
  const originalReplaceState = history.replaceState
  const wrapperState: HistoryWrapperState = {
    referenceCount: 1,
    originalPushState,
    originalReplaceState,
    wrappedPushState: originalPushState,
    wrappedReplaceState: originalReplaceState,
  }
  wrapperState.wrappedPushState = function (data, unused, url) {
    const state = wrapperState.referenceCount > 0 ? propagateShellSyncMarker(data) : data
    return originalPushState.call(history, state, unused, url)
  }
  wrapperState.wrappedReplaceState = function (data, unused, url) {
    const state = wrapperState.referenceCount > 0 ? propagateShellSyncMarker(data) : data
    return originalReplaceState.call(history, state, unused, url)
  }
  history.pushState = wrapperState.wrappedPushState
  history.replaceState = wrapperState.wrappedReplaceState
  Object.defineProperty(historyProperties, HISTORY_WRAPPER_MARKER, {
    configurable: true,
    value: wrapperState,
  })

  return () => releaseHistorySyncMarker(history, wrapperState)
}

/**
 * Removes the shell marker from the history entry of the committed location. Only the entry whose key
 * matches `locationKey` is touched, so a newer entry is never modified. The native replaceState bypasses
 * the wrapper and the shell patch, so the rewrite is not published.
 * @returns true when the marker was removed.
 */
const consumeShellSyncMarker = (locationKey: string): boolean => {
  const historyState = window.history.state as Record<string, unknown> | null
  if (historyState?.isRouterSync !== true || (historyState.key ?? 'default') !== locationKey) return false
  const entryState = { ...historyState }
  delete entryState.isRouterSync
  History.prototype.replaceState.call(window.history, entryState, '', window.location.href)
  return true
}

/**
 * Internal router sync component subscribing to current location topic.
 * @param children - nested content rendered with synced location context.
 * @returns Provider for synced location state.
 */
const RouterSync: FC<PropsWithChildren> = ({ children }) => {
  const locationHook = useLocation()
  const navigate = useNavigate()
  const routerUrl = toUrl(locationHook)
  const [currentLocation, setCurrentLocation] = useState<CurrentLocationTopicPayload>({
    url: locationHook.pathname,
    isFirst: false,
  })
  // Latest absolute URL this router has been asked to show. Updated synchronously when a shell
  // navigation is requested, so a following shell event compares against it, not against
  // React state that has not re-rendered yet.
  const knownUrlRef = useRef(routerUrl)
  const navigateRef = useRef(navigate)
  const lastPublishedUrlRef = useRef(routerUrl)
  const currentLocation$ = useTopic(undefined, CurrentLocationTopic)

  useLayoutEffect(() => {
    navigateRef.current = navigate
  })

  useLayoutEffect(() => installHistorySyncMarker(), [])

  useEffect(() => {
    let active = true
    // The topic event is only a trigger. The shell publishes from its patched pushState/replaceState, so
    // window.location already holds the location to show and cannot be stale or an echo of an older publish:
    // when it equals the committed router URL there is nothing to do.
    // Contract: every publisher must update window.location before it publishes CurrentLocationTopic.
    // The payload URL is never read, so an event published without moving the browser location is ignored.
    const syncWithBrowserLocation = () => {
      const target = toUrl(window.location)
      if (target === knownUrlRef.current) return
      if (toShellUrl(window.location.pathname) === undefined) {
        logger.warn('ignored browser URL outside the deployment path:', target)
        return
      }
      knownUrlRef.current = target
      navigateRef.current(target, { replace: true, state: { [SHELL_SYNC_MARKER]: true } })
    }

    const locationSubscription = currentLocation$.subscribe((location) => {
      if (!location.url) {
        return
      }
      // Deferred by one task so knownUrlRef already reflects our own commit when we publish ourselves.
      setTimeout(() => {
        if (active) syncWithBrowserLocation()
      }, 0)
    })

    return () => {
      active = false
      locationSubscription.unsubscribe()
    }
  }, [currentLocation$])

  // Publish the app's own navigations so the shell can update the browser URL.
  // A navigation requested by the shell is not published back: its history entry carries a marker that is
  // consumed at commit. Published URLs are shell-relative, like the URLs the shell publishes.
  // useLayoutEffect runs synchronously after DOM mutations so there is no
  // extra render between the URL change and the publish.
  useLayoutEffect(() => {
    knownUrlRef.current = routerUrl
    if (locationHook.pathname !== currentLocation.url) {
      setCurrentLocation({ url: locationHook.pathname, isFirst: false })
    }
    // The shell-requested navigation marks the history entry it committed with isRouterSync.
    // The marker is consumed only when window.history.state belongs to the committed location (matching key),
    // so a newer entry is never touched. Consumption uses a native replaceState, which bypasses the wrapper
    // and the shell patch, so nothing is published. The entry is then an ordinary app entry for later traversals.
    if (consumeShellSyncMarker(locationHook.key)) {
      lastPublishedUrlRef.current = routerUrl
      return
    }
    if (routerUrl === lastPublishedUrlRef.current) {
      return
    }
    lastPublishedUrlRef.current = routerUrl
    const shellUrl = toShellUrl(routerUrl)
    if (shellUrl === undefined) {
      logger.warn('not published, URL is outside the deployment path:', routerUrl)
      return
    }
    currentLocation$
      .publish({
        url: shellUrl,
        isFirst: false,
      })
      .catch((err) => {
        logger.error('publish failed:', err)
      })
  }, [routerUrl, locationHook.pathname, locationHook.key, currentLocation.url, currentLocation$])

  return <SyncedLocationContext.Provider value={currentLocation}>{children}</SyncedLocationContext.Provider>
}

/**
 * Wraps children with BrowserRouter and synced location provider.
 * @param children - content to render inside the synced router.
 * @returns Router provider component.
 */
export const SyncedRouterProvider: FC<{ children: ReactNode }> = ({ children }) => {
  return (
    <BrowserRouter>
      <RouterSync>{children}</RouterSync>
    </BrowserRouter>
  )
}
