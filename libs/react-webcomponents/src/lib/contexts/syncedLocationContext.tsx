import {
  createContext,
  type FC,
  type ReactNode,
  startTransition,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createPath, type Location, NavigationType, type Navigator, Router, type To } from 'react-router'
import { CurrentLocationTopic, type CurrentLocationTopicPayload } from '@onecx/integration-interface'
import { useTopic } from '@onecx/react-integration-interface'
import { getLocation } from '@onecx/accelerator'
import { createLogger } from '../utils/logger.utils'
import { SyncedNavigationContext, type SyncedNavigationApi, type SyncedRouterEntrypoint } from './syncedNavigation'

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
 * @param children - content to render inside the synced router.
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
      startTransition(() => setState({ action, location: readBrowserLocation(), source: 'app' }))
    }
    return {
      createHref,
      encodeLocation,
      go: (delta) => window.history.go(delta),
      push: (to, usr) => write(NavigationType.Push, to, usr),
      replace: (to, usr) => write(NavigationType.Replace, to, usr),
    }
  }, [])

  useLayoutEffect(() => {
    const onPopState = () => {
      knownUrlRef.current = toUrl(window.location)
      startTransition(() =>
        setState({ action: NavigationType.Pop, location: readBrowserLocation(), source: 'browser' })
      )
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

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
      knownUrlRef.current = target
      // Follow without a history write: the entry belongs to whoever navigated (the shell or another app).
      startTransition(() =>
        setState({ action: NavigationType.Pop, location: readBrowserLocation(createKey()), source: 'shell' })
      )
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
  }, [currentLocation$])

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

  // Contract placeholder: the behaviour behind this API is implemented in the following commits.
  const navigationApi = useMemo<SyncedNavigationApi>(
    () => ({
      entrypoint,
      appBasePath: undefined,
      registerNavigationGuard: () => () => undefined,
      subscribeLocationChanges: () => () => undefined,
      toDeploymentRelativeUrl: (absoluteUrl) => {
        const shellUrl = toShellUrl(absoluteUrl)
        return shellUrl === undefined ? undefined : `/${shellUrl}`
      },
      toAbsoluteUrl: (deploymentRelativeUrl) => `${getDeploymentPrefix()}${deploymentRelativeUrl.replace(/^\//, '')}`,
    }),
    [entrypoint]
  )

  const pathname = state.location.pathname
  const syncedLocation = useMemo<CurrentLocationTopicPayload>(() => ({ url: pathname, isFirst: false }), [pathname])

  return (
    <SyncedNavigationContext.Provider value={navigationApi}>
      <SyncedLocationContext.Provider value={syncedLocation}>
        <Router location={state.location} navigationType={state.action} navigator={navigator}>
          {children}
        </Router>
      </SyncedLocationContext.Provider>
    </SyncedNavigationContext.Provider>
  )
}
