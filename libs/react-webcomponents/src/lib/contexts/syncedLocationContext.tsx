import {
  createContext,
  type FC,
  type ReactNode,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createPath, type Location, NavigationType, type Navigator, Router, type To } from 'react-router'
import {
  CurrentLocationTopic,
  type CurrentLocationTopicPayload,
  type CurrentMfeTopic,
  type MfeInfo,
} from '@onecx/integration-interface'
import { AppStateContext, useTopic } from '@onecx/react-integration-interface'
import { getLocation } from '@onecx/accelerator'
import { createLogger } from '../utils/logger.utils'
import { removeTrailingSlash } from '../utils/href.utils'
import { ResolvedMfeContext } from './resolvedMfeContext'
import {
  SyncedNavigationContext,
  type SyncedLocationListener,
  type SyncedNavigationApi,
  type SyncedNavigationGuard,
  type SyncedNavigationRequest,
  type SyncedRouterEntrypoint,
} from './syncedNavigation'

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

/** How long an App may wait for its first `currentMfe` before a warning is logged. */
const APP_BASE_WAIT_WARNING_MS = 5000

/**
 * Absolute path of the app's base without trailing slash. `MfeInfo.baseHref` is relative to the deployment path
 * in most shells but may already contain it, and may end with the `$` of a shell route pattern.
 */
const toAppBasePath = (baseHref: string) => {
  const path = `/${baseHref}`.replace(/\/{2,}/g, '/').replace(/[/$]+$/, '')
  const deploymentPrefix = getDeploymentPrefix()
  return `${path}/`.startsWith(deploymentPrefix) ? path : removeTrailingSlash(`${deploymentPrefix}${path.slice(1)}`)
}

/** Whether a pathname belongs to the app base; every pathname does while the base is unknown (not an App). */
const isInsideAppBase = (pathname: string, appBasePath: string | undefined) =>
  appBasePath === undefined || pathname === appBasePath || pathname.startsWith(`${appBasePath}/`)

type HistoryEntry = { usr?: unknown; key?: unknown; idx?: unknown }

const readHistoryEntry = (): HistoryEntry | null => {
  const state: unknown = window.history.state
  return state && typeof state === 'object' ? (state as HistoryEntry) : null
}

const createKey = () => Math.random().toString(36).slice(2, 10)

/**
 * Reads the browser location the same way React Router's browser history does (`usr` state, `key`).
 * @param fallbackKey - key for an entry that was not written by a React Router, `'default'` when omitted.
 */
const readBrowserLocation = (fallbackKey = 'default'): Location => {
  const entry = readHistoryEntry()
  return {
    pathname: window.location.pathname,
    search: window.location.search,
    hash: window.location.hash,
    state: entry?.usr ?? null,
    key: typeof entry?.key === 'string' ? entry.key : fallbackKey,
  }
}

const createHref = (to: To) => (typeof to === 'string' ? to : createPath(to))

const encodeLocation = (to: To) => {
  const url = new URL(createHref(to).replace(/ $/, '%20'), window.location.href)
  return { pathname: url.pathname, search: url.search, hash: url.hash }
}

/**
 * Where the current location came from: the app's own navigation, browser back/forward, or the shell.
 * Only back/forward is published to the shell.
 */
type LocationSource = 'app' | 'browser' | 'shell'

type BrowserState = { action: NavigationType; location: Location; source: LocationSource }

/** Runs one guard. A guard that throws or rejects does not block the navigation, like the existing guard wrappers. */
const runGuard = async (guard: SyncedNavigationGuard, request: SyncedNavigationRequest) => {
  try {
    return await guard(request)
  } catch (error) {
    logger.warn('navigation guard failed, the navigation is allowed:', error)
    return true
  }
}

/**
 * Wraps children with a browser router that is kept in step with the OneCX shell.
 *
 * The router is React Router's public `<Router>` with a navigator owned here instead of `BrowserRouter`:
 * - The app's own navigations write React Router shaped history entries (`{ usr, key, idx }`). They are not
 *   published: the shell patches `pushState`/`replaceState` and announces every history write itself.
 * - Back/forward traversals (popstate) are published to `CurrentLocationTopic` as shell-relative URLs, because
 *   no history write happens that the shell could announce.
 * - A `CurrentLocationTopic` event is only a trigger. One task later the router reads `window.location`, which the
 *   publisher has already moved, and follows it by updating its own location state. It does not write a history
 *   entry for that, so it never publishes it back, never overwrites the entry another router on the page wrote,
 *   and needs no change to the global `window.history`.
 * - The last URL the router was asked to show is updated synchronously on every history write, popstate and
 *   shell sync, never at commit, so an event that arrives while a navigation is still rendering (React Router
 *   updates run in a transition and can wait for lazy routes) does not replay it.
 * - For the `app` entrypoint the children are rendered only after the first `currentMfe` value is known, so the app
 *   base (`appBasePath`, `useAppHref`) is available before the app routes. Without app state it does not wait.
 *   Once the base is known, an App follows only shell URLs under it; Remote Components follow every URL inside the
 *   deployment path.
 * - Integrations reach the router through `useSyncedNavigation()`: registered guards are asked before an own
 *   navigation writes history, and location listeners are told about every change the router applies.
 * @param children - content to render inside the synced router.
 * @param entrypoint - what the router is mounted for, see {@link SyncedRouterEntrypoint}.
 * @returns Router provider component.
 */
export const SyncedRouterProvider: FC<{ children: ReactNode; entrypoint?: SyncedRouterEntrypoint }> = ({
  children,
  entrypoint,
}) => {
  const [state, setState] = useState<BrowserState>(() => ({
    action: NavigationType.Pop,
    location: readBrowserLocation(),
    source: 'browser',
  }))
  const knownUrlRef = useRef(toUrl(window.location))
  const committedUrlRef = useRef(knownUrlRef.current)
  const currentLocation$ = useTopic(undefined, CurrentLocationTopic)
  // The default value of AppStateContext is an empty object, so outside an AppStateProvider there is no topic.
  const appState = useContext(AppStateContext) as { currentMfe$?: CurrentMfeTopic }
  const currentMfe$ = entrypoint === 'app' ? appState.currentMfe$ : undefined
  const [resolvedApp, setResolvedApp] = useState<{ mfe: MfeInfo; basePath: string } | undefined>(undefined)
  // Read by the shell follow, which runs outside React rendering, so it is kept in a ref as well.
  const appBasePathRef = useRef<string | undefined>(undefined)

  useEffect(() => {
    if (!currentMfe$) return
    const warning = setTimeout(() => {
      logger.warn(`currentMfe is still unknown after ${APP_BASE_WAIT_WARNING_MS} ms, the app is not rendered yet`)
    }, APP_BASE_WAIT_WARNING_MS)
    const subscription = currentMfe$.subscribe((mfe) => {
      clearTimeout(warning)
      const basePath = toAppBasePath(mfe.baseHref)
      appBasePathRef.current = basePath
      setResolvedApp({ mfe, basePath })
    })
    return () => {
      clearTimeout(warning)
      subscription.unsubscribe()
    }
  }, [currentMfe$])

  const currentMfe = resolvedApp?.mfe
  const appBasePath = resolvedApp?.basePath

  // The location most recently applied (not rendered): `from` of the next change and of guard requests.
  const appliedLocationRef = useRef(state.location)
  // Identifies the latest navigation request. Every applied change also moves it, which cancels a guarded
  // navigation that is still waiting for its guards.
  const latestRequestRef = useRef(0)
  // Registrations are wrapped so registering the same function twice yields two independent registrations.
  const guardsRef = useRef<{ guard: SyncedNavigationGuard }[]>([])
  const listenersRef = useRef<{ listener: SyncedLocationListener }[]>([])

  const applyLocation = useCallback((source: LocationSource, action: NavigationType, location: Location) => {
    latestRequestRef.current += 1
    const from = appliedLocationRef.current
    appliedLocationRef.current = location
    startTransition(() => setState({ action, location, source }))
    for (const { listener } of listenersRef.current) {
      try {
        listener({ source, from, to: location })
      } catch (error) {
        logger.error('location change listener failed:', error)
      }
    }
  }, [])

  const navigator = useMemo<Navigator>(() => {
    const write = (action: NavigationType.Push | NavigationType.Replace, to: To, usr: unknown) => {
      const current = readHistoryEntry()
      const index = typeof current?.idx === 'number' ? current.idx : 0
      const entry = { usr: usr ?? null, key: createKey(), idx: action === NavigationType.Push ? index + 1 : index }
      const href = createHref(to)
      try {
        if (action === NavigationType.Push) window.history.pushState(entry, '', href)
        else window.history.replaceState(entry, '', href)
      } catch (error) {
        // Same fallback as React Router: a state that cannot be cloned is a programming error, any other
        // failure (for example a browser limit on history calls) falls back to a document navigation.
        if (error instanceof DOMException && error.name === 'DataCloneError') throw error
        window.location[action === NavigationType.Push ? 'assign' : 'replace'](href)
        return
      }
      knownUrlRef.current = toUrl(window.location)
      applyLocation('app', action, readBrowserLocation())
    }
    // Without guards an own navigation is written synchronously, exactly like React Router's browser history.
    // With guards it waits for all of them and is written only if none refused and no newer navigation, popstate
    // or shell follow happened meanwhile.
    const navigate = (action: NavigationType.Push | NavigationType.Replace, to: To, usr: unknown) => {
      const requestId = ++latestRequestRef.current
      const guards = guardsRef.current.map(({ guard }) => guard)
      if (guards.length === 0) {
        write(action, to, usr)
        return
      }
      const request: SyncedNavigationRequest = {
        action: action === NavigationType.Push ? 'push' : 'replace',
        from: appliedLocationRef.current,
        to: { ...encodeLocation(to), state: usr ?? null, key: '' },
      }
      Promise.all(guards.map((guard) => runGuard(guard, request)))
        .then((results) => {
          if (requestId !== latestRequestRef.current) {
            logger.debug('navigation superseded while its guards were running:', createHref(to))
            return
          }
          if (results.some((allowed) => allowed === false)) {
            logger.debug('navigation cancelled by a guard:', createHref(to))
            return
          }
          write(action, to, usr)
        })
        .catch((error) => {
          logger.error('navigation failed:', error)
        })
    }
    return {
      createHref,
      encodeLocation,
      go: (delta) => window.history.go(delta),
      push: (to, usr) => navigate(NavigationType.Push, to, usr),
      replace: (to, usr) => navigate(NavigationType.Replace, to, usr),
    }
  }, [applyLocation])

  useLayoutEffect(() => {
    const onPopState = () => {
      knownUrlRef.current = toUrl(window.location)
      // Same rule as for shell follows: back/forward to another app's URL means the shell is about to unmount this
      // App, so it keeps its last page. The traversal still cancels a guarded navigation that is waiting.
      if (!isInsideAppBase(window.location.pathname, appBasePathRef.current)) {
        latestRequestRef.current += 1
        logger.debug('ignored back/forward to a URL outside the app base:', knownUrlRef.current)
        return
      }
      applyLocation('browser', NavigationType.Pop, readBrowserLocation())
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [applyLocation])

  useEffect(() => {
    let active = true
    let scheduled = false
    // The topic event is only a trigger. The shell publishes from its patched pushState/replaceState, so
    // window.location already holds the location to show and cannot be stale or an echo of an older publish:
    // when it equals the last URL this router was asked to show there is nothing to do.
    // Contract: every publisher must update window.location before it publishes CurrentLocationTopic.
    // The payload URL is never read, so an event published without moving the browser location is ignored.
    const followBrowserLocation = () => {
      const target = toUrl(window.location)
      if (target === knownUrlRef.current) return
      if (toShellUrl(window.location.pathname) === undefined) {
        logger.warn('ignored browser URL outside the deployment path:', target)
        return
      }
      // An App only shows URLs under its own base. Another app's URL means the shell is about to unmount this one,
      // so it keeps its last page instead of rendering a route tree (and a catch-all redirect) for a foreign URL.
      if (!isInsideAppBase(window.location.pathname, appBasePathRef.current)) {
        logger.debug('ignored browser URL outside the app base:', target)
        return
      }
      knownUrlRef.current = target
      // Follow without a history write: the entry belongs to whoever navigated (the shell or another app).
      applyLocation('shell', NavigationType.Pop, readBrowserLocation(createKey()))
    }

    const locationSubscription = currentLocation$.subscribe((location) => {
      if (!location.url || scheduled) {
        return
      }
      // Deferred by one task so the publisher has finished its history write before window.location is read.
      // Events delivered before that task runs are coalesced: they would all read the same window.location.
      scheduled = true
      setTimeout(() => {
        scheduled = false
        if (active) followBrowserLocation()
      }, 0)
    })

    return () => {
      active = false
      locationSubscription.unsubscribe()
    }
  }, [currentLocation$, applyLocation])

  // Publish back/forward traversals so the shell and the other routers on the page can follow them.
  // The app's own navigations are not published: the shell's history patch already announces every
  // pushState/replaceState, so publishing them here would announce them twice. A location followed from the
  // shell is not published back either. Published URLs are shell-relative, like the URLs the shell publishes.
  // useLayoutEffect runs synchronously after DOM mutations so there is no extra render between the URL change
  // and the publish.
  useLayoutEffect(() => {
    const routerUrl = toUrl(state.location)
    const previousUrl = committedUrlRef.current
    committedUrlRef.current = routerUrl
    if (state.source !== 'browser' || routerUrl === previousUrl) return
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
  }, [state, currentLocation$])

  const navigationApi = useMemo<SyncedNavigationApi>(
    () => ({
      entrypoint,
      appBasePath,
      registerNavigationGuard: (guard) => {
        const registration = { guard }
        guardsRef.current = [...guardsRef.current, registration]
        return () => {
          guardsRef.current = guardsRef.current.filter((entry) => entry !== registration)
        }
      },
      subscribeLocationChanges: (listener) => {
        const registration = { listener }
        listenersRef.current = [...listenersRef.current, registration]
        return () => {
          listenersRef.current = listenersRef.current.filter((entry) => entry !== registration)
        }
      },
      toDeploymentRelativeUrl: (absoluteUrl) => {
        const shellUrl = toShellUrl(absoluteUrl)
        return shellUrl === undefined ? undefined : `/${shellUrl}`
      },
      toAbsoluteUrl: (deploymentRelativeUrl) => `${getDeploymentPrefix()}${deploymentRelativeUrl.replace(/^\//, '')}`,
    }),
    [entrypoint, appBasePath]
  )

  const pathname = state.location.pathname
  const syncedLocation = useMemo<CurrentLocationTopicPayload>(() => ({ url: pathname, isFirst: false }), [pathname])

  // An App does not route before its base is known: a route tree rendered without it could redirect to a
  // wrong URL. The router state keeps following the browser meanwhile.
  if (currentMfe$ && !currentMfe) return null

  return (
    <SyncedNavigationContext.Provider value={navigationApi}>
      <SyncedLocationContext.Provider value={syncedLocation}>
        <Router location={state.location} navigationType={state.action} navigator={navigator}>
          <ResolvedMfeContext.Provider value={currentMfe}>{children}</ResolvedMfeContext.Provider>
        </Router>
      </SyncedLocationContext.Provider>
    </SyncedNavigationContext.Provider>
  )
}
