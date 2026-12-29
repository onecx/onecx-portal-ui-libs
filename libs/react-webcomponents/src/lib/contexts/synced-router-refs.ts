import { useRef, useState, type MutableRefObject } from 'react'
import type { Location } from 'react-router'
import { readBrowserEntry, type BrowserEntry } from './browser-entry'
import { toUrl } from './browser-location'
import { NavigationActivity } from './navigation-activity'
import { ShellRequestListeners } from './shell-request-listeners'
import type { ShellRequestState } from './shell-request-state'
import type { TraversalListener } from './traversal-notification'
import { useNavigationLifetime } from './use-navigation-lifetime'
import type { SyncedLocationListener, SyncedNavigationGuard, SyncedShellGuard } from './syncedNavigation'

/** Mutable location bookkeeping of a synced router. */
export interface LocationRefs {
  knownUrl: MutableRefObject<string>
  observedEntry: MutableRefObject<BrowserEntry>
  appliedEntry: MutableRefObject<BrowserEntry>
  /** The location most recently applied (not rendered): `from` of the next change and of guard requests. */
  appliedLocation: MutableRefObject<Location>
  /**
   * Identifies the latest navigation request. Every applied change also moves it, which cancels a guarded
   * navigation that is still waiting for its guards.
   */
  latestRequest: MutableRefObject<number>
}

/** Tracks the running navigation and whether the router is still mounted. */
export interface NavigationControl {
  activity: NavigationActivity
  hold: MutableRefObject<(() => void) | undefined>
  active: MutableRefObject<boolean>
}

/**
 * Guards and listeners registered through `useSyncedNavigation()`, plus the Shell request state.
 * Registrations are wrapped so registering the same function twice yields two independent registrations.
 */
export interface RouterRegistrations {
  guards: MutableRefObject<{ guard: SyncedNavigationGuard }[]>
  listeners: MutableRefObject<{ listener: SyncedLocationListener }[]>
  traversalListeners: MutableRefObject<TraversalListener[]>
  shellGuards: MutableRefObject<{ guard: SyncedShellGuard }[]>
  shellRequestListeners: ShellRequestListeners
  shellState: ShellRequestState
}

/** Creates the location bookkeeping, starting from the browser's current entry. */
export function useLocationRefs(initialLocation: Location): LocationRefs {
  const knownUrl = useRef(toUrl(window.location))
  const observedEntry = useRef(readBrowserEntry())
  const appliedEntry = useRef(readBrowserEntry())
  const appliedLocation = useRef(initialLocation)
  const latestRequest = useRef(0)
  return { knownUrl, observedEntry, appliedEntry, appliedLocation, latestRequest }
}

/** Creates the navigation activity and ties pending navigations to the router's lifetime. */
export function useNavigationControl(latestRequest: MutableRefObject<number>): NavigationControl {
  const [activity] = useState(() => new NavigationActivity())
  const hold = useRef<(() => void) | undefined>(undefined)
  const active = useNavigationLifetime(latestRequest, hold, activity)
  return { activity, hold, active }
}

/** Creates the empty registrations of a synced router. */
export function useRouterRegistrations(): RouterRegistrations {
  const guards = useRef<{ guard: SyncedNavigationGuard }[]>([])
  const listeners = useRef<{ listener: SyncedLocationListener }[]>([])
  const traversalListeners = useRef<TraversalListener[]>([])
  const shellGuards = useRef<{ guard: SyncedShellGuard }[]>([])
  const [shellRequestListeners] = useState(() => new ShellRequestListeners())
  const [shellState] = useState<ShellRequestState>(() => ({}))
  return { guards, listeners, traversalListeners, shellGuards, shellRequestListeners, shellState }
}
