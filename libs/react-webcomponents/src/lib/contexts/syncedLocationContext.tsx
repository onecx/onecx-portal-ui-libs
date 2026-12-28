import { createContext, type FC, type ReactNode, useContext, useMemo, useState } from 'react'
import { NavigationType, Router } from 'react-router'
import type { CurrentLocationTopicPayload } from '@onecx/integration-interface'
import { ResolvedMfeContext } from './resolvedMfeContext'
import { readBrowserLocation } from './browser-location'
import type { BrowserState } from './use-apply-location'
import { useSyncedRouter } from './use-synced-router'
import {
  SyncedNavigationContext,
  type BrowserTraversalPublicationFailure,
  type SyncedRouterEntrypoint,
} from './syncedNavigation'

/**
 * React context carrying the current synced location payload.
 */
export const SyncedLocationContext = createContext<CurrentLocationTopicPayload | undefined>(undefined)

const BrowserTraversalPublicationFailureContext = createContext<BrowserTraversalPublicationFailure | undefined>(
  undefined
)

/**
 * Returns this router's last failed browser traversal announcement.
 * Delivery is unknown even for a synchronous throw; failures are not automatically retried.
 * The failure remains available after the app's initial route gate opens.
 * @returns The last failure, or `undefined` if none has been observed.
 */
export const useBrowserTraversalPublicationFailure = (): BrowserTraversalPublicationFailure | undefined =>
  useContext(BrowserTraversalPublicationFailureContext)

/**
 * Wraps children with a browser router that is kept in step with the OneCX shell.
 *
 * The router is React Router's public `<Router>` with a navigator owned here instead of `BrowserRouter`:
 * - The app's own navigations write React Router shaped history entries (`{ usr, key, idx }`). They are not
 *   published: the shell patches `pushState`/`replaceState` and announces every history write itself.
 * - Back/forward traversals (popstate) are published to `CurrentLocationTopic` as shell-relative URLs, because
 *   no history write happens that the shell could announce.
 * - A `CurrentLocationTopic` event is only a trigger. One task later the router reads `window.location`, which the
 *   publisher has already moved, and follows it after registered Shell checks finish. It does not write a history
 *   entry for that, so it never publishes it back, never overwrites the entry another router on the page wrote,
 *   and needs no change to the global `window.history`.
 * - The last URL the router was asked to show is updated synchronously on every history write, popstate and
 *   shell sync, never at commit, so an event that arrives while a navigation is still rendering (React Router
 *   updates run in a transition and can wait for lazy routes) does not replay it.
 * - For the `app` entrypoint the children are rendered only after the first `currentMfe` value is known, so the app
 *   base (`appBasePath`, `useAppHref`) is available before the app routes. Without app state it does not wait.
 *   Once the base is known, an App follows only shell URLs under it; Remote Components follow every URL inside the
 *   deployment path.
 * - Integrations register guards through `useSyncedNavigation()`. Browser traversals are checked after the URL
 *   moves; a refusal replaces the traversed entry with the last agreed location.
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
  }))
  const [publicationFailure, setPublicationFailure] = useState<BrowserTraversalPublicationFailure>()
  const { navigator, navigationApi, currentMfe$, currentMfe } = useSyncedRouter({
    entrypoint,
    initialLocation: state.location,
    setState,
    reportPublicationFailure: setPublicationFailure,
  })

  const pathname = state.location.pathname
  const syncedLocation = useMemo<CurrentLocationTopicPayload>(() => ({ url: pathname, isFirst: false }), [pathname])

  // An App does not route before its base is known: a route tree rendered without it could redirect to a
  // wrong URL. Early location changes are applied only after checking the resolved base.
  if (currentMfe$ && !currentMfe) return null

  return (
    <BrowserTraversalPublicationFailureContext.Provider value={publicationFailure}>
      <SyncedNavigationContext.Provider value={navigationApi}>
        <SyncedLocationContext.Provider value={syncedLocation}>
          <Router location={state.location} navigationType={state.action} navigator={navigator}>
            <ResolvedMfeContext.Provider value={currentMfe}>{children}</ResolvedMfeContext.Provider>
          </Router>
        </SyncedLocationContext.Provider>
      </SyncedNavigationContext.Provider>
    </BrowserTraversalPublicationFailureContext.Provider>
  )
}
