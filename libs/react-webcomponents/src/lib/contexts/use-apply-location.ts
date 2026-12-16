import { startTransition, useCallback } from 'react'
import type { Location, NavigationType } from 'react-router'
import { createLogger } from '../utils/logger.utils'
import { readBrowserEntry } from './browser-entry'
import { toUrl } from './browser-location'
import { rememberBrowserEntry } from './browser-traversal'
import type { NavigationActivity } from './navigation-activity'
import type { LocationRefs, RouterRegistrations } from './synced-router-refs'
import type { SyncedLocationChange, SyncedLocationListener } from './syncedNavigation'

const logger = createLogger('RouterSync')

/**
 * Where the current location came from: the app's own navigation, browser back/forward, or the shell.
 * Only back/forward is published to the shell.
 */
export type LocationSource = 'app' | 'browser' | 'browser-silent' | 'shell'

/** Location rendered by the router together with how it was reached. */
export type BrowserState = { action: NavigationType; location: Location }

/** Applies a location change to the router. */
export type ApplyRouterLocation = (source: LocationSource, action: NavigationType, location: Location) => void

/** Router state that applying a location updates. */
export interface LocationChangeContext {
  location: LocationRefs
  activity: NavigationActivity
  registrations: RouterRegistrations
  setState: (state: BrowserState) => void
}

/** Returns the callback that applies a location change, stable while activity and Shell state are. */
export function useApplyLocation(context: LocationChangeContext): ApplyRouterLocation {
  const { activity, registrations } = context
  const { shellState } = registrations
  return useCallback(
    (source: LocationSource, action: NavigationType, location: Location) =>
      applyRouterLocation(context, { source, action, location }),
    // The context adds only refs and a stable state setter.
    [activity, shellState]
  )
}

function applyRouterLocation(
  context: LocationChangeContext,
  { source, action, location }: { source: LocationSource; action: NavigationType; location: Location }
): void {
  const { location: refs, activity, registrations, setState } = context
  const { shellState } = registrations
  refs.latestRequest.current += 1
  refs.observedEntry.current = { ...readBrowserEntry(), url: toUrl(location) }
  refs.appliedEntry.current = refs.observedEntry.current
  shellState.pending = undefined
  shellState.unapplied = false
  shellState.active = undefined
  shellState.appRequest = undefined
  if (source === 'app' || source === 'shell') rememberBrowserEntry()
  const from = refs.appliedLocation.current
  refs.appliedLocation.current = location
  startTransition(() => setState({ action, location }))
  notifyLocationListeners(registrations.listeners.current, {
    source: source === 'browser-silent' ? 'browser' : source,
    from,
    to: location,
  })
  activity.finishCurrent('applied')
}

function notifyLocationListeners(
  listeners: { listener: SyncedLocationListener }[],
  change: SyncedLocationChange
): void {
  for (const { listener } of listeners) {
    try {
      listener({ ...change })
    } catch (error) {
      logger.error('location change listener failed:', error)
    }
  }
}
